package com.boutiquetravel.cart;

import com.boutiquetravel.catalog.SellerProfile;
import com.boutiquetravel.catalog.SellerProfileRepository;
import com.boutiquetravel.catalog.TourDeparture;
import com.boutiquetravel.catalog.TourDepartureRepository;
import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.common.gst.GstBreakup;
import com.boutiquetravel.common.gst.GstCalculator;
import com.boutiquetravel.common.money.MoneyUtils;
import com.boutiquetravel.common.time.FinancialYear;
import com.boutiquetravel.config.CartProperties;
import com.boutiquetravel.user.AppUserRepository;
import com.boutiquetravel.user.CustomerProfile;
import com.boutiquetravel.user.CustomerProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static com.boutiquetravel.cart.CartDtos.AddCartItemRequest;
import static com.boutiquetravel.cart.CartDtos.CartItemResponse;
import static com.boutiquetravel.cart.CartDtos.CartResponse;

@Service
public class CartService {

    private final CartRepository carts;
    private final CartItemRepository cartItems;
    private final TourDepartureRepository departures;
    private final CustomerProfileRepository profiles;
    private final SellerProfileRepository sellers;
    private final AppUserRepository users;
    private final CartProperties properties;
    private final Clock clock;

    public CartService(CartRepository carts, CartItemRepository cartItems,
                       TourDepartureRepository departures, CustomerProfileRepository profiles,
                       SellerProfileRepository sellers, AppUserRepository users,
                       CartProperties properties, Clock clock) {
        this.carts = carts;
        this.cartItems = cartItems;
        this.departures = departures;
        this.profiles = profiles;
        this.sellers = sellers;
        this.users = users;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public CartResponse getCart(Long userId) {
        Cart cart = loadOrCreate(userId);
        return toResponse(cart, userId);
    }

    @Transactional
    public CartResponse addItem(Long userId, AddCartItemRequest request) {
        Cart cart = loadOrCreate(userId);
        TourDeparture departure = departures.findById(request.departureId())
                .orElseThrow(() -> ApiException.notFound("DEPARTURE_NOT_FOUND", "Departure not found"));
        ensureBookable(departure);

        CartItem item = cartItems.findByCartIdAndDepartureId(cart.getId(), departure.getId()).orElse(null);
        int totalSeats = request.seats() + (item == null ? 0 : item.getSeats());
        ensureWithinSeatLimit(totalSeats);
        ensureAvailability(departure, totalSeats);

        if (item == null) {
            // Snapshot the price at add time; later price changes surface as warnings, not silent repricing.
            item = new CartItem(cart, departure, request.seats(), MoneyUtils.scale(departure.getPricePerSeat()));
        } else {
            item.setSeats(totalSeats);
        }
        cartItems.save(item);
        return toResponse(cart, userId);
    }

    @Transactional
    public CartResponse updateItem(Long userId, Long itemId, int seats) {
        Cart cart = requireActiveCart(userId);
        CartItem item = cartItems.findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> ApiException.notFound("CART_ITEM_NOT_FOUND", "Cart item not found"));
        ensureWithinSeatLimit(seats);
        ensureAvailability(item.getDeparture(), seats);
        item.setSeats(seats);
        return toResponse(cart, userId);
    }

    @Transactional
    public CartResponse removeItem(Long userId, Long itemId) {
        Cart cart = requireActiveCart(userId);
        CartItem item = cartItems.findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> ApiException.notFound("CART_ITEM_NOT_FOUND", "Cart item not found"));
        cartItems.delete(item);
        cartItems.flush();
        return toResponse(cart, userId);
    }

    private Cart loadOrCreate(Long userId) {
        Optional<Cart> existing = carts.findByUserIdAndStatus(userId, CartStatus.ACTIVE);
        if (existing.isPresent()) {
            return existing.get();
        }
        if (!users.existsById(userId)) {
            throw ApiException.unauthorized("Account no longer exists");
        }
        carts.insertActiveCartIfAbsent(userId);
        return carts.findByUserIdAndStatus(userId, CartStatus.ACTIVE)
                .orElseThrow(() -> new IllegalStateException("Could not create cart for user " + userId));
    }

    private Cart requireActiveCart(Long userId) {
        return carts.findByUserIdAndStatus(userId, CartStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("CART_EMPTY", "There is no open cart"));
    }

    private void ensureBookable(TourDeparture departure) {
        if (departure.getStatus() != com.boutiquetravel.catalog.DepartureStatus.SCHEDULED) {
            throw ApiException.unprocessable("DEPARTURE_NOT_BOOKABLE", "This departure is not open for booking");
        }
        if (departure.getDepartureDate().isBefore(today())) {
            throw ApiException.unprocessable("DEPARTURE_IN_PAST", "This departure has already left");
        }
    }

    private void ensureWithinSeatLimit(int seats) {
        if (seats > properties.maxSeatsPerBooking()) {
            throw ApiException.unprocessable("SEAT_LIMIT_EXCEEDED",
                    "A single booking is limited to %d seats".formatted(properties.maxSeatsPerBooking()));
        }
    }

    private void ensureAvailability(TourDeparture departure, int seats) {
        if (departure.getSeatsAvailable() < seats) {
            throw ApiException.conflict("SOLD_OUT",
                    "Only %d seat(s) remain on this departure".formatted(departure.getSeatsAvailable()));
        }
    }

    private CartResponse toResponse(Cart cart, Long userId) {
        CustomerProfile profile = profiles.findByUserId(userId)
                .orElseThrow(() -> new IllegalStateException("Customer profile missing for user " + userId));
        SellerProfile seller = sellers.findById(SellerProfile.SINGLETON_ID)
                .orElseThrow(() -> new IllegalStateException(
                        "Seller profile is not configured; insert seller_profile row id=1"));
        boolean intraState = profile.getStateCode().equals(seller.getStateCode());

        List<CartItem> items = cartItems.findByCartIdOrderByIdAsc(cart.getId());
        List<CartItemResponse> itemResponses = new ArrayList<>(items.size());
        List<String> warnings = new ArrayList<>();
        BigDecimal subtotal = MoneyUtils.zero();
        BigDecimal cgstTotal = MoneyUtils.zero();
        BigDecimal sgstTotal = MoneyUtils.zero();
        BigDecimal igstTotal = MoneyUtils.zero();
        BigDecimal grandTotal = MoneyUtils.zero();
        int seatCount = 0;

        for (CartItem item : items) {
            TourDeparture departure = item.getDeparture();
            BigDecimal currentPrice = MoneyUtils.scale(departure.getPricePerSeat());
            GstBreakup gst = GstCalculator.compute(currentPrice, item.getSeats(),
                    departure.getTaxRate().getGstRate(), intraState);
            boolean priceChanged = currentPrice.compareTo(MoneyUtils.scale(item.getPriceSnapshot())) != 0;

            subtotal = subtotal.add(gst.taxableValue());
            cgstTotal = cgstTotal.add(gst.cgst());
            sgstTotal = sgstTotal.add(gst.sgst());
            igstTotal = igstTotal.add(gst.igst());
            grandTotal = grandTotal.add(gst.lineTotal());
            seatCount += item.getSeats();

            collectWarnings(item, departure, currentPrice, priceChanged, warnings);

            itemResponses.add(new CartItemResponse(
                    item.getId(), departure.getId(), departure.getTour().getCode(),
                    departure.getTour().getTitle(), departure.getTour().getDestination(),
                    departure.getDepartureDate(), departure.getReturnDate(), item.getSeats(),
                    item.getPriceSnapshot(), currentPrice, priceChanged, departure.getSeatsAvailable(),
                    gst.taxableValue(), gst.rate(), gst.cgst(), gst.sgst(), gst.igst(), gst.lineTotal()));
        }

        if (items.isEmpty()) {
            warnings.add("Your cart is empty");
        }

        return new CartResponse(cart.getId(), cart.getStatus().name(), cart.getCurrency(), seatCount,
                itemResponses, MoneyUtils.scale(subtotal), MoneyUtils.scale(cgstTotal),
                MoneyUtils.scale(sgstTotal), MoneyUtils.scale(igstTotal), MoneyUtils.scale(grandTotal),
                profile.getStateCode(), warnings);
    }

    private void collectWarnings(CartItem item, TourDeparture departure, BigDecimal currentPrice,
                                 boolean priceChanged, List<String> warnings) {
        String label = "%s on %s".formatted(departure.getTour().getTitle(), departure.getDepartureDate());
        if (departure.getStatus() != com.boutiquetravel.catalog.DepartureStatus.SCHEDULED) {
            warnings.add("Departure %s is no longer available".formatted(label));
        }
        if (departure.getDepartureDate().isBefore(today())) {
            warnings.add("Departure %s has already passed".formatted(label));
        }
        if (item.getSeats() > departure.getSeatsAvailable()) {
            warnings.add("Only %d seat(s) remain for %s".formatted(departure.getSeatsAvailable(), label));
        }
        if (priceChanged) {
            warnings.add("Price for %s changed from %s to %s".formatted(label,
                    item.getPriceSnapshot().toPlainString(), currentPrice.toPlainString()));
        }
    }

    private LocalDate today() {
        return LocalDate.now(clock.withZone(FinancialYear.INDIA));
    }
}
