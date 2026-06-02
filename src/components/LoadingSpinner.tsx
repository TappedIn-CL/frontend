export default function LoadingSpinner({
  size = 'lg',
  label,
}: {
  size?: 'sm' | 'lg'
  label?: string
}) {
  const videoSize = size === 'sm' ? 80 : 160

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${size === 'sm' ? 'py-1' : ''}`}>
      <video
        autoPlay
        loop
        muted
        playsInline
        width={videoSize}
        height={videoSize}
        style={{ display: 'block', mixBlendMode: 'multiply' }}
      >
        <source src="/animation.webm" type="video/webm" />
        <source src="/animation.mp4" type="video/mp4" />
      </video>
      {label && (
        <p className="text-[13px] font-medium text-stone-400 font-sans tracking-wide">{label}</p>
      )}
    </div>
  )
}
