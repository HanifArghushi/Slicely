import { z } from 'zod'

/**the is the Zod validation schemas for API routes*/

// ============================================
// order schemas
// ============================================
export const orderItemSchema = z.object({
  cartItemId: z.string(),
  itemId: z.string(),
  categoryId: z.string(),
  name: z.object({
    fi: z.string(),
    en: z.string(),
  }),
  quantity: z.number().int().positive().max(50),
  basePrice: z.number().nonnegative(),
  unitPrice: z.number().nonnegative(),
  totalPrice: z.number().nonnegative(),
  // optional fields
  size: z.object({
    id: z.string(),
    name: z.object({ fi: z.string(), en: z.string() }),
  }).optional(),
  quantityOption: z.object({
    quantity: z.number(),
    price: z.number(),
  }).optional(),
  sizeSelection: z.object({
    id: z.string(),
    name: z.object({ fi: z.string(), en: z.string() }),
    price: z.number(),
  }).optional(),
  glutenFree: z.boolean().optional(),
  extraMeat: z.boolean().optional(),
  selectedToppings: z.array(z.string()).optional(),
  extraToppings: z.array(z.string()).optional(),
  spices: z.array(z.string()).optional(),
  isMeal: z.boolean().optional(),
  mealDrink: z.string().optional(),
  mealPriceAddition: z.number().optional(),
  side: z.object({
    id: z.string(),
    name: z.object({ fi: z.string(), en: z.string() }),
    price: z.number(),
  }).optional(),
  specialInstructions: z.string().max(200).optional(),
})

export const createOrderSchema = z.object({
  customerName: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .transform(val => val.trim()),
  customerPhone: z.string()
    .min(6, 'Phone must be at least 6 characters')
    .max(20, 'Phone must be less than 20 characters')
    .transform(val => val.trim()),
  customerEmail: z.string()
    .email('Invalid email format')
    .optional()
    .nullable()
    .transform(val => val?.trim() || null),
  items: z.array(orderItemSchema)
    .min(1, 'Order must contain at least one item')
    .max(50, 'Order can contain at most 50 different items'),
  subtotal: z.number().nonnegative(),
  total: z.number().nonnegative(),
  discountId: z.string().optional().nullable(),
  discountName: z.string().optional().nullable(),
  discountPercent: z.number().min(0).max(100).optional().nullable(),
  discountAmount: z.number().nonnegative().optional().nullable(),
  specialInstructions: z.string()
    .max(500, 'Special instructions must be less than 500 characters')
    .optional()
    .nullable(),
  isPreOrder: z.boolean().default(false),
  preOrderDateTime: z.string().optional().nullable(),  // accepts "YYYY-MM-DDTHH:mm" format
  language: z.enum(['fi', 'en']).default('fi'),
  // honeypot field, must be empty (bots fill hidden fields)
  website: z.string().max(0, 'Invalid submission').optional().default(''),
}).refine(
  (data) => !data.isPreOrder || data.preOrderDateTime,
  { message: 'Pre-order requires date and time', path: ['preOrderDateTime'] }
)

export const updateOrderSchema = z.object({
  status: z.enum(['PENDING', 'SCHEDULED', 'ACCEPTED', 'READY', 'COMPLETED', 'REJECTED', 'CANCELLED']).optional(),
  prepTime: z.number().int().positive().max(240).optional(),
  // reused for both REJECTED and CANCELLED — shown to the customer on the confirmation page
  rejectionReason: z.string().max(500).optional(),
})

// ============================================
// category schemas
// ============================================

export const createCategorySchema = z.object({
  nameFi: z.string()
    .min(1, 'Finnish name is required')
    .max(100, 'Name must be less than 100 characters'),
  nameEn: z.string()
    .min(1, 'English name is required')
    .max(100, 'Name must be less than 100 characters'),
  type: z.enum(['regular', 'pizza', 'drink', 'side']).default('regular'),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const updateCategorySchema = z.object({
  nameFi: z.string()
    .min(1, 'Finnish name is required')
    .max(100, 'Name must be less than 100 characters')
    .optional(),
  nameEn: z.string()
    .min(1, 'English name is required')
    .max(100, 'Name must be less than 100 characters')
    .optional(),
  sortOrder: z.number().int().nonnegative().optional(),
})

// ============================================
// menu item schemas
// ============================================

export const createMenuItemSchema = z.object({
  categoryId: z.string().min(1, 'Category ID is required'),
  nameFi: z.string()
    .min(1, 'Finnish name is required')
    .max(200, 'Name must be less than 200 characters'),
  nameEn: z.string()
    .min(1, 'English name is required')
    .max(200, 'Name must be less than 200 characters'),
  contentsFi: z.string().max(500).optional().nullable(),
  contentsEn: z.string().max(500).optional().nullable(),
  // one price per key, e.g. { default: 9.9 } or { normal: 12.9, family: 21.5 };
  // the allowed keys depend on the category and are checked in the route (src/lib/menu-prices.ts)
  prices: z.record(z.string(), z.number()),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const updateMenuItemSchema = z.object({
  categoryId: z.string().optional(),
  nameFi: z.string()
    .min(1)
    .max(200)
    .optional(),
  nameEn: z.string()
    .min(1)
    .max(200)
    .optional(),
  contentsFi: z.string().max(500).optional().nullable(),
  contentsEn: z.string().max(500).optional().nullable(),
  // replaces the whole prices object when given (checked against the category in the route)
  prices: z.record(z.string(), z.number()).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  isAvailable: z.boolean().optional(),
})

// ============================================
// settings schema
// ============================================

const dayScheduleSchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)'),
  close: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)'),
  closed: z.boolean(),
})

export const settingsSchema = z.object({
  openingHours: z.object({
    monday: dayScheduleSchema,
    tuesday: dayScheduleSchema,
    wednesday: dayScheduleSchema,
    thursday: dayScheduleSchema,
    friday: dayScheduleSchema,
    saturday: dayScheduleSchema,
    sunday: dayScheduleSchema,
  }),
})

// ============================================
// helper function to validate and return errors
// ============================================

export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data)
  
  if (!result.success) {
    //get the first error message
    const firstError = result.error.issues[0]
    const path = firstError.path.join('.')
    const message = path ? `${path}: ${firstError.message}` : firstError.message
    return { success: false, error: message }
  }
  
  return { success: true, data: result.data }
}
