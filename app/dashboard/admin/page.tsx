import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { logout } from "@/actions/auth"
import { getAllTimeEntries } from "@/actions/time"
import { getMessagesForAdmin, sendMessage } from "@/actions/messages"
import { adminRequired } from "@/lib/auth"
import { supabaseAdmin } from "@/lib/supabase"
import { format, formatDuration, intervalToDuration } from "date-fns"
import { ptBR } from "date-fns/locale"
import { LogOut, Send } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default async function AdminDashboardPage() {
  await adminRequired() // Ensure only admin can access

  const { data: allTimeEntries, error: timeError } = await getAllTimeEntries()
  const { data: allMessages, error: messageError } = await getMessagesForAdmin()

  const { data: users, error: usersError } = await supabaseAdmin.from("users").select("id, email").neq("role", "admin") // Get all non-admin users

  const usersMap = new Map(users?.map((user) => [user.id, user.email]))
  const adminUser = users?.find((user) => user.email === "gesildo@example.com") // Assuming Gesildo is the admin

  return (
    <div className="flex flex-col min-h-screen bg-gray-100 dark:bg-gray-950 p-4 md:p-8">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Dashboard do Administrador</h1>
        <form action={logout}>
          <Button variant="outline">
            <LogOut className="mr-2 h-4 w-4" /> Sair
          </Button>
        </form>
      </header>

      <main className="grid gap-8 lg:grid-cols-2 flex-1">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Registros de Horas de Usuários</CardTitle>
            <CardDescription>Visualize todas as entradas de tempo dos usuários.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] w-full rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Início</TableHead>
                    <TableHead>Fim</TableHead>
                    <TableHead className="text-right">Duração</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allTimeEntries?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        Nenhum registro de tempo encontrado.
                      </TableCell>
                    </TableRow>
                  )}
                  {allTimeEntries?.map((entry) => {
                    const startTime = new Date(entry.start_time)
                    const endTime = entry.end_time ? new Date(entry.end_time) : null
                    const duration =
                      endTime && entry.duration_minutes
                        ? formatDuration(intervalToDuration({ start: startTime, end: endTime }), { locale: ptBR })
                        : "Em andamento"
                    return (
                      <TableRow key={entry.id}>
                        <TableCell>{entry.users?.email || "N/A"}</TableCell>
                        <TableCell>{format(startTime, "dd/MM/yyyy", { locale: ptBR })}</TableCell>
                        <TableCell>{format(startTime, "HH:mm:ss", { locale: ptBR })}</TableCell>
                        <TableCell>{endTime ? format(endTime, "HH:mm:ss", { locale: ptBR }) : "-"}</TableCell>
                        <TableCell className="text-right">{duration}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
            {timeError && <p className="text-red-500 text-sm">{timeError.message}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enviar Mensagem para Usuário</CardTitle>
            <CardDescription>Envie uma mensagem para um usuário específico.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form action={sendMessage} className="space-y-2">
              <Label htmlFor="receiver-select">Para</Label>
              <Select name="receiverId" required>
                <SelectTrigger id="receiver-select">
                  <SelectValue placeholder="Selecione um usuário" />
                </SelectTrigger>
                <SelectContent>
                  {users?.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label htmlFor="message-content">Mensagem</Label>
              <Textarea id="message-content" name="content" placeholder="Digite sua mensagem aqui..." required />
              <Button type="submit" className="w-full">
                <Send className="mr-2 h-4 w-4" /> Enviar Mensagem
              </Button>
            </form>
            {usersError && <p className="text-red-500 text-sm">{usersError.message}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Todas as Mensagens</CardTitle>
            <CardDescription>Visualize todas as mensagens enviadas e recebidas.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] w-full rounded-md border p-4">
              {allMessages?.length === 0 && (
                <p className="text-center text-muted-foreground">Nenhuma mensagem encontrada.</p>
              )}
              {allMessages?.map((msg) => (
                <div
                  key={msg.id}
                  className={`mb-2 p-2 rounded-lg ${msg.sender_id === adminUser?.id ? "bg-blue-100 dark:bg-blue-900 ml-auto text-right" : "bg-gray-100 dark:bg-gray-800 mr-auto text-left"}`}
                >
                  <p className="text-sm font-medium">
                    De: {msg.sender?.email || "N/A"} Para: {msg.receiver?.email || "N/A"}
                  </p>
                  <p className="text-sm">{msg.content}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {format(new Date(msg.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </p>
                </div>
              ))}
            </ScrollArea>
            {messageError && <p className="text-red-500 text-sm">{messageError.message}</p>}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
