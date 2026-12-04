import { Menu, Bell, LogOut, User } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'

interface HeaderProps {
  onMenuClick: () => void
  title?: string
}

export function Header({ onMenuClick, title }: HeaderProps) {
  const { profile, signOut } = useAuthStore()
  const { toast } = useToast()

  const handleSignOut = async () => {
    await signOut()
    toast({ title: 'Sessão encerrada', description: 'Você foi desconectado com sucesso.' })
  }

  const initials = profile?.nome
    ? profile.nome
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?'

  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 h-16 px-4 bg-background border-b border-border">
      {/* Menu hamburger (mobile) */}
      <div className="flex items-center gap-2 lg:hidden">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-md hover:bg-muted transition-colors"
        >
          <Menu className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="CLA MAKER LAB" className="w-8 h-8 rounded-lg object-contain bg-black" />
          <span className="text-xs font-black text-foreground">CLA <span className="text-orange-500">MAKER LAB</span></span>
        </div>
      </div>

      {/* Título da página */}
      {title && (
        <h2 className="text-base font-bold text-foreground hidden sm:block">{title}</h2>
      )}

      <div className="flex-1" />

      {/* Ações direita */}
      <div className="flex items-center gap-2">
        <button className="relative p-2 rounded-md hover:bg-muted transition-colors">
          <Bell className="w-5 h-5 text-muted-foreground" />
        </button>

        {/* Avatar + nome */}
        <div className="flex items-center gap-3 pl-2 border-l border-border">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-semibold text-foreground leading-tight">
              {profile?.nome ?? 'Usuário'}
            </p>
            <p className="text-xs text-muted-foreground">
              {profile?.role ?? 'Gestor'}
            </p>
          </div>

          <div className="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-800 flex items-center justify-center text-orange-600 dark:text-orange-400 text-xs font-black shadow-sm">
            {initials}
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleSignOut}
            title="Sair"
            className="text-muted-foreground hover:text-destructive"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}
