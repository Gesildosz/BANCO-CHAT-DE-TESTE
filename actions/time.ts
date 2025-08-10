"use server"

import { adminRequired, loginRequired } from "@/lib/auth"
import { supabaseAdmin } from "@/lib/supabase"
import { revalidatePath } from "next/cache"

export async function recordTime(formData: FormData) {
  const session = await loginRequired()
  const userId = session.userId as string
  const action = formData.get("action") as "start" | "stop"

  if (action === "start") {
    const { data, error } = await supabaseAdmin
      .from("time_entries")
      .insert({ user_id: userId, start_time: new Date().toISOString() })
      .select()
      .single()

    if (error) {
      console.error("Error starting time:", error.message)
      return { error: "Failed to start time." }
    }
    revalidatePath("/dashboard/user")
    return { success: true, entry: data }
  } else if (action === "stop") {
    const entryId = formData.get("entryId") as string
    const startTime = formData.get("startTime") as string

    if (!entryId || !startTime) {
      return { error: "Missing entry ID or start time." }
    }

    const endTime = new Date()
    const start = new Date(startTime)
    const durationMinutes = Math.round((endTime.getTime() - start.getTime()) / (1000 * 60))

    const { data, error } = await supabaseAdmin
      .from("time_entries")
      .update({ end_time: endTime.toISOString(), duration_minutes: durationMinutes })
      .eq("id", entryId)
      .eq("user_id", userId) // Ensure user can only stop their own entry
      .select()
      .single()

    if (error) {
      console.error("Error stopping time:", error.message)
      return { error: "Failed to stop time." }
    }
    revalidatePath("/dashboard/user")
    return { success: true, entry: data }
  }
  return { error: "Invalid action." }
}

export async function getUserTimeEntries(userId: string) {
  const session = await loginRequired() // Ensure user is logged in
  // Admin can view any user's entries, regular user can only view their own
  if (session.role !== "admin" && session.userId !== userId) {
    return { error: "Unauthorized to view these time entries." }
  }

  const { data, error } = await supabaseAdmin
    .from("time_entries")
    .select("*")
    .eq("user_id", userId)
    .order("start_time", { ascending: false })

  if (error) {
    console.error("Error fetching user time entries:", error.message)
    return { error: "Failed to fetch time entries." }
  }
  return { data }
}

export async function getAllTimeEntries() {
  await adminRequired() // Only admin can view all entries

  const { data, error } = await supabaseAdmin.from("time_entries").select("*, users(email)") // Join with users table to get user email

  if (error) {
    console.error("Error fetching all time entries:", error.message)
    return { error: "Failed to fetch all time entries." }
  }
  return { data }
}
