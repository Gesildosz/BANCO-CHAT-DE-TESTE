"use server"

import { createSession, deleteSession } from "@/lib/session"
import { supabaseAdmin } from "@/lib/supabase"
import { redirect } from "next/navigation"
import bcrypt from "bcryptjs"

export async function login(formData: FormData) {
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  if (!email || !password) {
    return { error: "Email and password are required." }
  }

  const { data: users, error } = await supabaseAdmin
    .from("users")
    .select("id, email, password_hash, role")
    .eq("email", email)
    .single()

  if (error || !users) {
    console.error("Login error:", error?.message || "User not found in DB for email:", email)
    return { error: "Invalid credentials." }
  }

  const passwordMatch = await bcrypt.compare(password, users.password_hash)

  if (!passwordMatch) {
    return { error: "Invalid credentials." }
  }

  await createSession(users.id, users.role)

  if (users.role === "admin") {
    redirect("/dashboard/admin")
  } else {
    redirect("/dashboard/user")
  }
}

export async function logout() {
  await deleteSession()
  redirect("/login")
}

// This action is for seeding initial users.
// In a real app, you'd have a proper registration flow.
export async function seedInitialUsers() {
  console.log("Attempting to seed initial users...")
  const password = "123456"
  const hashedPassword = await bcrypt.hash(password, 10)

  const usersToSeed = [
    { email: "isac@example.com", password_hash: hashedPassword, role: "user" },
    { email: "gesildo@example.com", password_hash: hashedPassword, role: "admin" },
  ]

  for (const user of usersToSeed) {
    const { data, error } = await supabaseAdmin
      .from("users")
      .upsert({ email: user.email, password_hash: user.password_hash, role: user.role }, { onConflict: "email" })
      .select() // Ensure we select data to check if upsert was successful

    if (error) {
      console.error(`Error seeding user ${user.email}:`, error.message)
    } else if (data && data.length > 0) {
      console.log(`User ${user.email} seeded/updated successfully. ID: ${data[0].id}`)
    } else {
      console.log(`User ${user.email} upserted, but no data returned.`)
    }
  }
  console.log("Finished seeding initial users attempt.")
}
