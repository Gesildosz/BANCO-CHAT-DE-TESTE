"use server"

import { adminRequired, loginRequired } from "@/lib/auth"
import { supabaseAdmin } from "@/lib/supabase"
import { revalidatePath } from "next/cache"

export async function sendMessage(formData: FormData) {
  const session = await loginRequired()
  const senderId = session.userId as string
  const receiverId = formData.get("receiverId") as string
  const content = formData.get("content") as string

  if (!receiverId || !content) {
    return { error: "Receiver and content are required." }
  }

  const { data, error } = await supabaseAdmin
    .from("messages")
    .insert({ sender_id: senderId, receiver_id: receiverId, content: content })
    .select()
    .single()

  if (error) {
    console.error("Error sending message:", error.message)
    return { error: "Failed to send message." }
  }
  revalidatePath("/dashboard/user")
  revalidatePath("/dashboard/admin")
  return { success: true, message: data }
}

export async function getMessagesForUser() {
  const session = await loginRequired()
  const userId = session.userId as string

  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("*, sender:sender_id(email), receiver:receiver_id(email)")
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching messages:", error.message)
    return { error: "Failed to fetch messages." }
  }
  return { data }
}

export async function getMessagesForAdmin() {
  await adminRequired()

  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("*, sender:sender_id(email), receiver:receiver_id(email)")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching all messages for admin:", error.message)
    return { error: "Failed to fetch all messages." }
  }
  return { data }
}

export async function markMessageAsRead(messageId: string) {
  const session = await loginRequired()
  const userId = session.userId as string

  const { error } = await supabaseAdmin
    .from("messages")
    .update({ is_read: true })
    .eq("id", messageId)
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`) // Only sender/receiver can mark as read

  if (error) {
    console.error("Error marking message as read:", error.message)
    return { error: "Failed to mark message as read." }
  }
  revalidatePath("/dashboard/user")
  revalidatePath("/dashboard/admin")
  return { success: true }
}
