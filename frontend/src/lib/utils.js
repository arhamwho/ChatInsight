import clsx from 'clsx'

export function cn(...inputs) {
  return clsx(inputs)
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-IN').format(value)
}
