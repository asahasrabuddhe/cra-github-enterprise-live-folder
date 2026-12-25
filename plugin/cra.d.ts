// The parts of Cra's live folder plugin API this plugin uses.
// https://github.com/crabrowser/cra/blob/main/docs/live-folder-plugins.md

declare const cra: {
    session: {
        fetch(url: string, options?: {headers?: Record<string, string>}): SessionResponse;
    };
};

interface SessionResponse {
    status: number;
    url: string;
    body: string;
}

type ErrorCode = "notSignedIn" | "rateLimited" | "network" | "unexpectedPage";

interface Choice {
    id: string;
    title: string;
    enabledByDefault?: boolean;
}

interface Presentation {
    folderTitle: string;
    menuTitle: string;
    icon: string;
    filters: Required<Choice>[];
    optionGroups?: {id: string; title: string; choices: Choice[]}[];
    groups?: {title: string; description: string};
    setup?: {
        key: string;
        title: string;
        message: string;
        placeholder: string;
        defaultValue: string;
        invalidTitle: string;
        invalidMessage: string;
    };
    statusMessages: Record<ErrorCode, string>;
}

interface FolderInput {
    settings: Record<string, string | undefined>;
    filters: string[];
    state?: Record<string, string>;
}

interface PageChange extends FolderInput {
    url?: string;
    previousURL?: string;
}

interface Item {
    id: string;
    url: string;
    title: string;
    subtitle: string | null;
    group: string;
    createdAt: number | null;
    details: {draft: boolean};
}

interface Snapshot {
    items: Item[];
    actions: {title: string; url: string}[];
    preservedGroups: string[];
}

interface SignIn {
    title: string;
    url: string;
    warning: string;
    emptyText?: string;
    failureText?: string;
    failureURL?: string;
    instanceLabel?: string;
    detailLabel?: string;
}

interface Plugin {
    describe(): Presentation;
    refresh(input: FolderInput): Snapshot;
    signIn(input: FolderInput): SignIn;
    pageChanged(input: PageChange): {state: Record<string, string>; refreshAfter: number[]; checkSignIn: boolean};
}
