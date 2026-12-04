import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Printer, Lock, Mail } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
})

type LoginForm = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginForm) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Erro ao entrar',
        description:
          error.message === 'Invalid login credentials'
            ? 'E-mail ou senha inválidos.'
            : error.message,
      })
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-zinc-950 to-neutral-900 p-4">
      {/* Background decorativo com brilho Maker Orange */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-orange-500/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo Oficial e Identidade Visual */}
        <div className="text-center mb-6">
          <div className="inline-block relative mb-3">
            <div className="w-28 h-28 mx-auto rounded-2xl bg-black border-2 border-orange-500/40 shadow-2xl shadow-orange-500/30 overflow-hidden flex items-center justify-center p-1">
              <img
                src="/logo.png"
                alt="CLA MAKER LAB"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-[9px] font-black uppercase tracking-wider shadow-md">
              3D Print ERP
            </div>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight mt-2 flex items-center justify-center gap-1.5">
            CLA <span className="text-orange-500">MAKER LAB</span>
          </h1>
          <p className="text-slate-400 text-xs font-semibold tracking-widest uppercase mt-0.5">
            IMAGINE • CRIE • IMPRIMA
          </p>
        </div>

        <Card className="border-white/10 bg-white/5 backdrop-blur-md shadow-2xl">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-white text-xl font-bold">Acesso ao Sistema</CardTitle>
            <CardDescription className="text-slate-400 text-xs">
              Entre com suas credenciais de gestor para acessar o painel
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300 text-xs font-medium">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    autoComplete="email"
                    className="pl-10 bg-black/40 border-white/15 text-white placeholder:text-slate-500 focus-visible:ring-orange-500"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-400 text-xs">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300 text-xs font-medium">
                  Senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="pl-10 pr-10 bg-black/40 border-white/15 text-white placeholder:text-slate-500 focus-visible:ring-orange-500"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-400 text-xs">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 mt-2 shadow-lg shadow-orange-500/25 transition-all"
                loading={isSubmitting}
              >
                {isSubmitting ? 'Entrando...' : 'Entrar no Sistema'}
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t border-white/10 text-center">
              <p className="text-slate-500 text-[11px]">
                © CLA MAKER LAB — Gestão 360° • Manufatura Aditiva & 3D
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
