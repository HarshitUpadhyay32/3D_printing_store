import { z } from "zod";

export const ALLOWED_MODEL_EXTENSIONS = [".stl", ".obj", ".3mf"] as const;
export const MAX_MODEL_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(?:\+91[\-\s]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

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
  couponCode: z.string().trim().max(32).optional(),
  address: addressSchema.extend({
    email: z.string().trim().email("Enter a valid email address"),
  }),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type MagicLinkInput = z.infer<typeof magicLinkSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type OrderCreateRequestInput = z.infer<typeof orderCreateRequestSchema>;
