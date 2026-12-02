import { echo } from '@laravel/echo-react';
import { useEffect, useEffectEvent } from 'react';

const realtime = Boolean(import.meta.env.VITE_REVERB_APP_KEY);

/**
 * Listens on a private channel the page's live props already hold. It only removes its own listener:
 * leaving the channel, as `useEcho` does on unmount, would also cut off Inertia's subscription.
 */
export function useLiveEvent<T>(channel: string, event: string, handler: (payload: T) => void) {
    const onEvent = useEffectEvent(handler);

    useEffect(() => {
        if (!realtime) return;

        const listener = (payload: T) => onEvent(payload);
        const subscription = echo().private(channel).listen(`.${event}`, listener);

        return () => {
            subscription.stopListening(`.${event}`, listener);
        };
    }, [channel, event]);
}
