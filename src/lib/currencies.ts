export const MAIN_CURRENCY = 'EGP'

// Amounts are stored with two decimals, so currencies with three (KWD, BHD, OMR, JOD) are left out.
export const CURRENCIES = [
	MAIN_CURRENCY,
	'USD',
	'EUR',
	'GBP',
	'SAR',
	'AED',
	'QAR',
	'TRY',
	'CHF',
	'CAD',
	'AUD',
	'CNY',
	'INR',
	'JPY'
] as const

export type Currency = (typeof CURRENCIES)[number]
