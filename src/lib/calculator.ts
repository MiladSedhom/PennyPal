export type Calculate = Awaited<ReturnType<typeof loadCalculator>>

const ARITHMETIC_ONLY = /^[\d\s.+\-*/%()]+$/

function normalize(text: string): string {
	return text.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').trim()
}

function round(value: number, decimals: number): number {
	const factor = 10 ** decimals
	return Math.round((value + Number.EPSILON) * factor) / factor
}

export function parseNumber(text: string, decimals: number): number | null {
	const normalized = normalize(text)
	if (!/^-?(\d+\.?\d*|\.\d+)$/.test(normalized)) return null
	return round(Number(normalized), decimals)
}

/** Loads math.js on first use, because most amounts are plain numbers that don't need it. */
export async function loadCalculator() {
	const math = await import('mathjs/number')
	const { evaluate } = math.create({
		evaluateDependencies: math.evaluateDependencies,
		addDependencies: math.addDependencies,
		subtractDependencies: math.subtractDependencies,
		multiplyDependencies: math.multiplyDependencies,
		divideDependencies: math.divideDependencies,
		unaryMinusDependencies: math.unaryMinusDependencies,
		unaryPlusDependencies: math.unaryPlusDependencies
	})

	return (expression: string, decimals: number): number | null => {
		const normalized = normalize(expression)
		if (!ARITHMETIC_ONLY.test(normalized)) return null
		try {
			const result: unknown = evaluate(normalized)
			return typeof result === 'number' && Number.isFinite(result) ? round(result, decimals) : null
		} catch {
			return null
		}
	}
}
