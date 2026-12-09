import { z } from "zod";

export const ALLOWED_MODEL_EXTENSIONS = [".stl", ".obj", ".3mf"] as const;
export const MAX_MODEL_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(
    /^(?:\+91[\-\s]?)?[6-9]\d{9}$/,
    "Enter a valid 10-digit Indian mobile number",
  );

export const indianPinCodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code");

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  phone: indianPhoneSchema.optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const magicLinkSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: indianPhoneSchema.optional().or(z.literal("")),
});

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter recipient name").max(80),
  phone: indianPhoneSchema,
  line1: z.string().trim().min(5, "Enter house/flat/street address").max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter city").max(64),
  state: z.string().trim().min(2, "Enter state").max(64),
  postalCode: indianPinCodeSchema,
  country: z.literal("IN").default("IN"),
  isDefault: z.boolean().default(false),
});

export const cartOrderItemSchema = z.object({
  productId: z.string().uuid("Invalid product id"),
  variantId: z.string().uuid("Invalid variant id").nullable().optional(),
  quantity: z.number().int().min(1).max(50),
});

export const orderCreateRequestSchema = z.object({
  items: z.array(cartOrderItemSchema).min(1, "Cart cannot be empty").max(50),
  couponCode: z.string().trim().max(32).optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  saveAddress: z.boolean().optional().default(false),
  address: addressSchema.extend({
    email: z.string().trim().email("Enter a valid email address"),
  }),
});

export const orderVerifyRequestSchema = z.object({
  orderId: z.string().uuid("Invalid order id"),
  razorpayOrderId: z.string().trim().min(5, "Missing Razorpay order id"),
  razorpayPaymentId: z.string().trim().min(5, "Missing Razorpay payment id"),
  razorpaySignature: z.string().trim().min(10, "Missing payment signature"),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  source: z.string().trim().max(40).default("home"),
});

export const couponValidateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Enter a coupon code")
    .max(32, "Coupon code is too long")
    .transform((v) => v.toUpperCase()),
  subtotalPaise: z.number().int().min(0),
});

export const reviewCreateSchema = z.object({
  productId: z.string().uuid("Invalid product id"),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, "Add a short headline").max(100),
  body: z.string().trim().min(10, "Write at least 10 characters").max(1000),
});

export const wishlistToggleSchema = z.object({
  productId: z.string().uuid("Invalid product id"),
  variantId: z.string().uuid("Invalid variant id").nullable().optional(),
});

export const cartStockCheckSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .max(50),
});

/** Strip angle brackets / control characters from user-authored plain text notes and reviews. */
export function sanitizePlainText(value: string): string {
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type MagicLinkInput = z.infer<typeof magicLinkSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type OrderCreateRequestInput = z.infer<typeof orderCreateRequestSchema>;
export type OrderVerifyRequestInput = z.infer<typeof orderVerifyRequestSchema>;
export type NewsletterInput = z.infer<typeof newsletterSchema>;
export type CouponValidateInput = z.infer<typeof couponValidateSchema>;
export type ReviewCreateInput = z.infer<typeof reviewCreateSchema>;
