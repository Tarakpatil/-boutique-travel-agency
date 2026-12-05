-- =====================================================================
-- Repeatable dev-only seed (loaded by the local/dev/test profiles).
-- Never part of the production Flyway location.
-- =====================================================================

INSERT INTO seller_profile (id, legal_name, trade_name, gstin, address_line1, address_line2,
                            city, state_code, postal_code, country, email, phone, terms)
VALUES (1, 'Wayfarer Trails Private Limited', 'Wayfarer Trails',
        '32ABCDE1234F1Z5', '2nd Floor, Marine Drive', 'Ernakulam',
        'Kochi', '32', '682031', 'IN', 'hello@wayfarertrails.test', '+91 484 000 0000',
        'Prices are per person on twin sharing. GST charged as applicable. Cancellation as per policy.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO tour (code, title, destination, summary, description, duration_days,
                  inclusions, exclusions, hero_image_url, status)
VALUES
    ('kerala-backwaters', 'Kerala Backwaters & Spice Hills', 'Kerala',
     'Six slow days through Kochi, Munnar tea country and an overnight houseboat.',
     'A small-group journey through Kerala''s backwaters and spice hills. Maximum 12 guests, local guides throughout.',
     6, 'Boutique stays, daily breakfast, houseboat night, airport transfers',
     'Flights, lunches and dinners unless stated, travel insurance', NULL, 'PUBLISHED'),
    ('ladakh-grand-circuit', 'Ladakh Grand Circuit', 'Ladakh',
     'Eight days across high passes, monasteries and the Nubra dunes.',
     'A high-altitude small-group circuit with acclimatisation days built into the itinerary.',
     8, 'Hotels and camps, all breakfasts, inner-line permits, local guide',
     'Flights to Leh, personal gear, travel insurance', NULL, 'PUBLISHED'),
    ('meghalaya-living-roots', 'Meghalaya Living Root Trails', 'Meghalaya',
     'Five days of root bridges, caves and Khasi home kitchens.',
     'A walking-led small-group tour through Meghalaya with stays in family-run guesthouses.',
     5, 'Guesthouses, breakfasts, guided walks, transfers',
     'Flights, insurance, personal expenses', NULL, 'PUBLISHED'),
    ('himachal-winter-escape', 'Himachal Winter Escape', 'Himachal Pradesh',
     'A draft itinerary for a winter week in the Kullu valley.',
     'Draft tour pending final hotel contracts.', 7, 'To be confirmed', 'To be confirmed', NULL, 'DRAFT')
ON CONFLICT (code) DO NOTHING;

INSERT INTO tour_departure (tour_id, departure_date, return_date, capacity, seats_available,
                            price_per_seat, tax_rate_id, status)
SELECT t.id, v.departure_date, v.return_date, v.capacity, v.capacity, v.price, tr.id, 'SCHEDULED'
FROM (VALUES
    ('kerala-backwaters', DATE '2027-02-13', DATE '2027-02-18', 12, 42500.00),
    ('kerala-backwaters', DATE '2027-11-14', DATE '2027-11-19', 12, 44500.00),
    ('ladakh-grand-circuit', DATE '2027-06-19', DATE '2027-06-26', 10, 68900.00),
    ('ladakh-grand-circuit', DATE '2027-09-04', DATE '2027-09-11', 10, 71500.00),
    ('meghalaya-living-roots', DATE '2027-03-06', DATE '2027-03-10', 8, 37900.00),
    ('meghalaya-living-roots', DATE '2027-10-02', DATE '2027-10-06', 8, 39900.00)
) AS v(tour_code, departure_date, return_date, capacity, price)
JOIN tour t ON t.code = v.tour_code
JOIN tax_rate tr ON tr.code = CASE WHEN v.tour_code = 'meghalaya-living-roots'
                                   THEN 'TOUR_OP_18' ELSE 'TOUR_OP_5' END
ON CONFLICT (tour_id, departure_date) DO NOTHING;
