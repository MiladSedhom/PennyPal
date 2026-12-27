import { getLocalTimeZone, type DateValue } from '@internationalized/date'

/** Another day at the same time of day, so payments keep their order within a day. */
export function moveToDay(original: string | Date, day: DateValue): Date {
	const time = new Date(original)
	const moved = day.toDate(getLocalTimeZone())
	moved.setHours(time.getHours(), time.getMinutes(), time.getSeconds(), time.getMilliseconds())
	return moved
}
