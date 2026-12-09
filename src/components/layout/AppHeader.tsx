interface AppHeaderProps {
  capturing: boolean
}

export default function AppHeader({ capturing }: AppHeaderProps) {
  return (
    <header className="app-header">
      <p className="app-header__brand">KEY//TEST</p>
      <p
        className="app-header__status"
        data-state={capturing ? 'active' : 'paused'}
      >
        <span className="app-header__dot" aria-hidden="true" />
        {capturing
          ? 'Capturando'
          : 'En pausa · haz clic en la página para capturar'}
      </p>
    </header>
  )
}
