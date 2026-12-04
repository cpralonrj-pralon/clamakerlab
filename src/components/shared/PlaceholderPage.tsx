import { Construction } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

interface PlaceholderPageProps {
  title: string
  description?: string
  fase?: string
}

export function PlaceholderPage({ title, description, fase }: PlaceholderPageProps) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{title}</h1>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-20 gap-4">
          <Construction className="w-16 h-16 text-muted-foreground/30" />
          <div className="text-center">
            <h3 className="font-semibold text-foreground">Módulo em desenvolvimento</h3>
            <p className="text-muted-foreground text-sm mt-1">
              Este módulo será implementado em uma próxima fase do projeto.
            </p>
            {fase && (
              <span className="inline-flex mt-3 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium">
                {fase}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
