import "server-only"
import { decrypt } from "@/lib/session" // updateSession will no longer be called here
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export async function getSession() {
  const session = cookies().get("session")?.value
  if (!session) return null
  return await decrypt(session)
}

export async function loginRequired() {
  const session = await getSession()
  if (!session) {
    redirect("/login")
  }
  // REMOVIDO: await updateSession() // Não renovar a sessão aqui, pois não é um Server Action/Route Handler
  return session
}

export async function adminRequired() {
  const session = await getSession()
  if (!session || session.role !== "admin") {
    redirect("/login") // Or to an unauthorized page
  }
  // REMOVIDO: await updateSession() // Não renovar a sessão aqui
  return session
}

export async function getUser() {
  const session = await getSession()
  if (!session) return null

  // In a real application, you might fetch user details from the database here
  // using session.userId to ensure the data is fresh and authorized.
  // For this example, we'll just return the payload from the session.
  return {
    id: session.userId as string,
    role: session.role as string,
    email: session.email as string, // Assuming email is stored in session payload
  }
}

