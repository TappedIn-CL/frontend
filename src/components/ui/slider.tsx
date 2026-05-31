import * as React from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { cn } from '../../lib/utils'

type SliderVariant = 'default' | 'filter'

interface SliderProps extends React.ComponentProps<typeof SliderPrimitive.Root> {
  variant?: SliderVariant
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  variant = 'default',
  ...props
}: SliderProps) {
  const _values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max],
  )

  const trackClass = variant === 'filter' ? 'bg-stone-900' : 'bg-stone-200'
  const rangeClass = variant === 'filter' ? 'bg-[#f97316]' : 'bg-stone-900'
  const thumbClass =
    variant === 'filter'
      ? 'block size-[16px] shrink-0 rounded-full bg-stone-900 outline-none ring-2 ring-[#f97316]/40 transition-[box-shadow,transform] hover:scale-110 focus-visible:ring-4 disabled:opacity-50'
      : 'block size-[22px] shrink-0 rounded-full border-none bg-white shadow-[0_1px_6px_rgba(0,0,0,0.22),0_0_0_1.5px_rgba(0,0,0,0.08)] outline-none transition-shadow focus-visible:shadow-[0_2px_10px_rgba(0,0,0,0.28),0_0_0_2px_rgba(0,0,0,0.12)] disabled:pointer-events-none disabled:opacity-50'

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        'relative flex w-full touch-none items-center select-none',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className={cn('relative h-1 w-full grow overflow-hidden rounded-full', trackClass)}>
        <SliderPrimitive.Range className={cn('absolute h-full', rangeClass)} />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, i) => (
        <SliderPrimitive.Thumb key={i} className={thumbClass} />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
