// Private kitchen and admin accounts. The login emails and passwords come from the
// environment (KITCHEN_EMAIL / KITCHEN_PASSWORD / ADMIN_EMAIL / ADMIN_PASSWORD), so they never
// appear in the code. Used by prisma/seed.ts and the daily /api/cron/reset-demo route.

export interface AccountConfig {
  kitchenEmail: string
  kitchenPassword: string
  adminEmail: string
  adminPassword: string
}

// returns the account settings, or null if any of the four values is missing
export function getAccountConfig(): AccountConfig | null {
  const kitchenEmail = process.env.KITCHEN_EMAIL?.trim()
  const kitchenPassword = process.env.KITCHEN_PASSWORD
  const adminEmail = process.env.ADMIN_EMAIL?.trim()
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!kitchenEmail || !kitchenPassword || !adminEmail || !adminPassword) return null
  if (kitchenEmail.toLowerCase() === adminEmail.toLowerCase()) {
    throw new Error("KITCHEN_EMAIL and ADMIN_EMAIL must be different")
  }

  return { kitchenEmail, kitchenPassword, adminEmail, adminPassword }
}
