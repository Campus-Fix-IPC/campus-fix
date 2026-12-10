export type PushHandlers = {
    onOpen: (data: Record<string, unknown>) => void;
    onReceive: () => void;
    onTokenChange: (token: string) => void;
};

export const pushAvailable = false;
export const requestPushToken: () => Promise<string | null> = async () => null;
export const observePush: (handlers: PushHandlers) => () => void = () => () => {};
