import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { logout } from "@/actions/auth"
import { recordTime, getUserTimeEntries } from "@/actions/time"
import { getMessagesForUser, sendMessage } from "@/actions/messages"
import { getSession } from "@/lib/auth"
import { format, formatDuration, intervalToDuration } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Clock, LogOut, Send } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { supabaseAdmin } from "@/lib/supabase" // Importar supabaseAdmin

export default async function UserDashboardPage() {
  const session = await getSession()
  if (!session || session.role !== "user") {
    logout() // Redirect to login if not a user
    return null
  }

  const userId = session.userId as string
  const { data: timeEntries, error: timeError } = await getUserTimeEntries(userId)
  const { data: messages, error: messageError } = await getMessagesForUser()

  // NOVO: Obter o ID do administrador
  const { data: adminUser, error: adminError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("role", "admin")
    .single()

  if (adminError) {
    console.error("Error fetching admin user ID:", adminError.message)
    // Você pode querer lidar com este erro de forma mais robusta na UI
    return <div className="text-red-500">Erro ao carregar dados do administrador.</div>
  }

  const adminId = adminUser?.id

  const currentEntry = timeEntries?.find((entry) => !entry.end_time)

  return (
    <div className="flex flex-col min-h-screen bg-gray-100 dark:bg-gray-950 p-4 md:p-8">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Dashboard do Usuário</h1>
        <form action={logout}>
          <Button variant="outline">
            <LogOut className="mr-2 h-4 w-4" /> Sair
          </Button>
        </form>
      </header>

      <main className="grid gap-8 lg:grid-cols-2 xl:grid-cols-3 flex-1">
        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader>
            <CardTitle>Registro de Horas</CardTitle>
            <CardDescription>Gerencie suas entradas e saídas de tempo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentEntry ? (
              <form action={recordTime} className="space-y-2">
                <Input type="hidden" name="action" value="stop" />
                <Input type="hidden" name="entryId" value={currentEntry.id} />
                <Input type="hidden" name="startTime" value={currentEntry.start_time} />
                <p className="text-lg font-medium">
                  Tempo atual: {format(new Date(currentEntry.start_time), "HH:mm:ss", { locale: ptBR })}
                </p>
                <Button type="submit" className="w-full bg-red-500 hover:bg-red-600">
                  <Clock className="mr-2 h-4 w-4" /> Parar Registro
                </Button>
              </form>
            ) : (
              <form action={recordTime} className="space-y-2">
                <Input type="hidden" name="action" value="start" />
                <Button type="submit" className="w-full bg-green-500 hover:bg-green-600">
                  <Clock className="mr-2 h-4 w-4" /> Iniciar Registro
                </Button>
              </form>
            )}
            {timeError && <p className="text-red-500 text-sm">{timeError.message}</p>}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Histórico de Horas</CardTitle>
            <CardDescription>Suas entradas de tempo registradas.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] w-full rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Início</TableHead>
                    <TableHead>Fim</TableHead>
                    <TableHead className="text-right">Duração</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {timeEntries?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        Nenhum registro de tempo encontrado.
                      </TableCell>
                    </TableRow>
                  )}
                  {timeEntries?.map((entry) => {
                    const startTime = new Date(entry.start_time)
                    const endTime = entry.end_time ? new Date(entry.end_time) : null
                    const duration =
                      endTime && entry.duration_minutes
                        ? formatDuration(intervalToDuration({ start: startTime, end: endTime }), { locale: ptBR })
                        : "Em andamento"
                    return (
                      <TableRow key={entry.id}>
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
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader>
            <CardTitle>Mensagens para o Administrador</CardTitle>
            <CardDescription>Envie uma mensagem para o administrador.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form action={sendMessage} className="space-y-2">
              {/* NOVO: Usar o ID real do administrador */}
              <Input type="hidden" name="receiverId" value={adminId} />
              <Label htmlFor="message-content">Mensagem</Label>
              <Textarea id="message-content" name="content" placeholder="Digite sua mensagem aqui..." required />
              <Button type="submit" className="w-full">
                <Send className="mr-2 h-4 w-4" /> Enviar Mensagem
              </Button>
            </form>
            <Separator />
            <h3 className="text-lg font-semibold">Suas Mensagens</h3>
            <ScrollArea className="h-[200px] w-full rounded-md border p-4">
              {messages?.length === 0 && (
                <p className="text-center text-muted-foreground">Nenhuma mensagem encontrada.</p>
              )}
              {messages?.map((msg) => (
                <div
                  key={msg.id}
                  className={`mb-2 p-2 rounded-lg ${msg.sender_id === userId ? "bg-blue-100 dark:bg-blue-900 ml-auto text-right" : "bg-gray-100 dark:bg-gray-800 mr-auto text-left"}`}
                >
                  <p className="text-sm font-medium">{msg.sender.email === "gesildo@example.com" ? "Admin" : "Você"}</p>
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

