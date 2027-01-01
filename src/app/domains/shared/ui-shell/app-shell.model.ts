export interface NavItem {
    readonly label: string;
    readonly route: string;
    readonly icon: string;
    readonly showInBottomNav?: boolean;
}

export interface StorageStatusView {
    readonly label: string;
    readonly icon: string;
    readonly tone: 'neutral' | 'ok' | 'warn';
    readonly canRetry: boolean;
}
