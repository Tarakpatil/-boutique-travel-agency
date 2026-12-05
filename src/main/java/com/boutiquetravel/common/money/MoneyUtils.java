package com.boutiquetravel.common.money;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Single source of truth for money arithmetic: scale 2, HALF_UP.
 * Never use double/float for monetary values anywhere in the codebase.
 */
public final class MoneyUtils {

    public static final int SCALE = 2;
    public static final RoundingMode ROUNDING = RoundingMode.HALF_UP;
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private MoneyUtils() {
    }

    public static BigDecimal zero() {
        return BigDecimal.ZERO.setScale(SCALE, ROUNDING);
    }

    public static BigDecimal scale(BigDecimal value) {
        return value == null ? null : value.setScale(SCALE, ROUNDING);
    }

    public static BigDecimal multiply(BigDecimal unitPrice, int quantity) {
        value(unitPrice, "unitPrice");
        return scale(unitPrice.multiply(BigDecimal.valueOf(quantity)));
    }

    /** amount * percent / 100, rounded to paise. */
    public static BigDecimal percentOf(BigDecimal amount, BigDecimal percent) {
        value(amount, "amount");
        value(percent, "percent");
        return amount.multiply(percent).divide(HUNDRED, SCALE, ROUNDING);
    }

    public static BigDecimal sum(BigDecimal... values) {
        BigDecimal total = zero();
        for (BigDecimal value : values) {
            if (value != null) {
                total = total.add(value);
            }
        }
        return scale(total);
    }

    public static BigDecimal sum(Iterable<BigDecimal> values) {
        BigDecimal total = zero();
        for (BigDecimal value : values) {
            if (value != null) {
                total = total.add(value);
            }
        }
        return scale(total);
    }

    public static BigDecimal subtract(BigDecimal minuend, BigDecimal subtrahend) {
        return scale(value(minuend, "minuend").subtract(value(subtrahend, "subtrahend")));
    }

    /** Rounds to the nearest whole rupee and returns it as a 2dp amount. */
    public static BigDecimal nearestRupee(BigDecimal amount) {
        return value(amount, "amount").setScale(0, ROUNDING).setScale(SCALE, ROUNDING);
    }

    /** Difference introduced by rupee rounding, e.g. 26250.40 -> 0.60. */
    public static BigDecimal roundOff(BigDecimal amount) {
        return subtract(nearestRupee(amount), amount);
    }

    public static boolean isPositive(BigDecimal value) {
        return value != null && value.signum() > 0;
    }

    public static boolean isNegative(BigDecimal value) {
        return value != null && value.signum() < 0;
    }

    public static BigDecimal value(BigDecimal value, String field) {
        if (value == null) {
            throw new IllegalArgumentException(field + " must not be null");
        }
        return value;
    }
}
