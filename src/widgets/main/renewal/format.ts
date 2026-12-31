// Добавлено: деньги, даты по Москве и склонения — как в боте.

export function plural(n: number, one: string, few: string, many: string): string {
    const mod10 = n % 10
    const mod100 = n % 100
    if (mod10 === 1 && mod100 !== 11) return one
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
    return many
}

// Вся скидка от обычной цены, как в боте: за срок и личная вместе. Рубли и
// проценты вниз до целого, чтобы не обещать больше, чем есть.
export function saving(option: { amount: string; full_amount: string }): {
    percent: number
    rubles: number
} {
    const kopecks = (amount: string) => Math.round(Number(amount) * 100)
    const full = kopecks(option.full_amount)
    const saved = full - kopecks(option.amount)
    return {
        // +0,01: цены обрезаны до копеек, и ровные 10% бывают 9,998%.
        percent: Math.floor((saved / full) * 100 + 0.01),
        rubles: Math.floor(saved / 100)
    }
}

// «70 ₽ за 14 дней или 35 ₽ за 7 дней» — чем заменим месяц, если на карте не хватит денег.
export const retries = (list: { amount: string; days: number }[]) =>
    list
        .map((r) => `${money(r.amount)} за ${r.days} ${plural(r.days, 'день', 'дня', 'дней')}`)
        .join(' или ')

export const months = (n: number) => `${n} ${plural(n, 'месяц', 'месяца', 'месяцев')}`

export const devices = (n: number) => `${n} ${plural(n, 'устройство', 'устройства', 'устройств')}`

// "433.00" → "433 ₽", "433.50" → "433,50 ₽"
export function money(amount: string): string {
    const value = Number(amount)
    return `${value.toLocaleString('ru-RU', {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2
    })} ₽`
}

// «12 декабря 2026» — без «г.», которое добавляет toLocaleDateString.
export function moscowDate(iso: string): string {
    const parts = new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Europe/Moscow'
    }).formatToParts(new Date(iso))
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((p) => p.type === type)?.value ?? ''

    return `${part('day')} ${part('month')} ${part('year')}`
}
