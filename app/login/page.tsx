import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { login, seedInitialUsers } from "@/actions/auth"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function LoginPage() {
  const session = await getSession()
  if (session) {
    if (session.role === "admin") {
      redirect("/dashboard/admin")
    } else {
      redirect("/dashboard/user")
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-950">
      <Card className="mx-auto max-w-sm w-full">
        <CardHeader>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>Entre com seu email e senha para acessar sua conta.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={login} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" placeholder="m@example.com" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" name="password" type="password" required />
            </div>
            <Button type="submit" className="w-full">
              Entrar
            </Button>
          </form>
          <form action={seedInitialUsers} className="mt-4">
            <Button type="submit" variant="outline" className="w-full bg-transparent">
              Seed Users (Isac/Gesildo - 123456)
            </Button>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Clique para criar os usuários iniciais: Isac (usuário) e Gesildo (admin) com senha 123456.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
