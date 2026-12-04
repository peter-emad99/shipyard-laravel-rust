import '@inertiajs/core';

import type { SharedProps } from './index';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedProps;
        flashDataType: {
            toast?: string;
            api_token?: string;
        };
        /** Read by `AppLayout`. */
        layoutProps: {
            project?: string;
            wide?: boolean;
        };
    }
}
