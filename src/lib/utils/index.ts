import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { MAIN_CURRENCY, type Currency } from '#lib/currencies.js'

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null }

const moneyFormats = new Map<Currency, Intl.NumberFormat>()

/** Format an amount with its currency code, e.g. 2150 -> "EGP 2,150" and 99.5 -> "EGP 99.50". */
export function formatMoney(amount: number, currency: Currency = MAIN_CURRENCY): string {
	let format = moneyFormats.get(currency)
	if (!format) {
		format = new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency,
			currencyDisplay: 'code',
			trailingZeroDisplay: 'stripIfInteger'
		})
		moneyFormats.set(currency, format)
	}
	return format.format(amount)
}

export function formatRelativeTime(date: Date, locale: string = 'en'): string {
	const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })

	const diffMs = date.getTime() - Date.now()

	const seconds = Math.round(diffMs / 1000)
	const minutes = Math.round(seconds / 60)
	const hours = Math.round(minutes / 60)
	const days = Math.round(hours / 24)

	if (Math.abs(seconds) < 60) {
		return rtf.format(seconds, 'second')
	}

	if (Math.abs(minutes) < 60) {
		return rtf.format(minutes, 'minute')
	}

	if (Math.abs(hours) < 24) {
		return rtf.format(hours, 'hour')
	}

	return rtf.format(days, 'day')
}
