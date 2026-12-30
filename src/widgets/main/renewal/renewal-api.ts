// Добавлено: продление со страницы подписки. Те же ручки, что у бота и сайта
// (/api/renewal/options, /api/payments); человека бэкенд узнаёт по shortUuid
// из ссылки подписки в заголовке X-Subscription.

const API_URL = (import.meta.env.VITE_RENEWAL_API_URL ?? '').replace(/\/+$/, '')

export interface IRenewalOption {
    access_until: null | string
    amount: string
    discount_percent: number
    full_amount: string
    months: number
}

// Личная скидка, уже в ценах: «скидка 30% на следующую оплату, до 5 января».
export interface IDiscount {
    // Включено автопродление, а оно спишет обычную цену.
    manual_only: boolean
    text: string
}

export interface IUnbindDevice {
    hwid: string
    model: null | string
    os_version: null | string
    platform: null | string
}

// Чем повторим автосписание, если на карте не хватит денег на месяц.
export interface IRetry {
    amount: string
    days: number
}

export interface IRenewalOptions {
    data: IRenewalOption[]
    meta: {
        devices: number
        // Нет у старого бэкенда.
        discount?: IDiscount | null
        key_off: boolean
        max_devices: number
        min_devices: number
        // Нет у старого бэкенда.
        retries?: IRetry[]
        unbind: IUnbindDevice[]
    }
}

export class RenewalApiError extends Error {}

async function request<T>(shortUuid: string, path: string, init: RequestInit = {}): Promise<T> {
    let response: Response
    try {
        response = await fetch(`${API_URL}/api/${path}`, {
            ...init,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Subscription': shortUuid
            }
        })
    } catch {
        throw new RenewalApiError('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.')
    }

    const body = await response.json().catch(() => null)
    if (!response.ok) {
        throw new RenewalApiError(
            body?.message && response.status !== 401
                ? body.message
                : 'Не получилось. Обновите страницу и попробуйте ещё раз.'
        )
    }

    return body as T
}

export const isRenewalAvailable = API_URL !== ''

export function getRenewalOptions(shortUuid: string, devices?: number): Promise<IRenewalOptions> {
    const query = devices === undefined ? '' : `?devices=${devices}`
    return request(shortUuid, `renewal/options${query}`)
}

// saveCard — сохранить карту и списывать с неё автопродление (как в боте).
export async function createPayment(
    shortUuid: string,
    months: number,
    devices: number,
    saveCard: boolean
): Promise<string> {
    const { data } = await request<{ data: { confirmation_url: null | string } }>(
        shortUuid,
        'payments',
        {
            method: 'POST',
            body: JSON.stringify({ months, devices, save_method: saveCard })
        }
    )
    // Уходим только на https-страницу банка: не javascript: и не что-то ещё.
    if (!data.confirmation_url?.startsWith('https://')) {
        throw new RenewalApiError('Платёжная страница не открылась. Попробуйте ещё раз.')
    }

    return data.confirmation_url
}
