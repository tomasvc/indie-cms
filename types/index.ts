type ProjectStatus = 'proposal' | 'active' | 'on_hold' | 'review' | 'completed' | 'archived' | 'draft';
type ClientStatus = 'lead' | 'active' | 'archived';
type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'void';
type TaskStatus = 'todo' | 'in_progress' | 'done';
type PortfolioProjectStatus = 'draft' | 'published' | 'archived';
type PaymentMethod = 'bank_transfer' | 'stripe' | 'paypal' | 'cash' | 'other';
/** How tax applies to a client's invoices: the usual rate, reverse charge (the client accounts for it), or none. */
type TaxTreatment = 'standard' | 'reverse_charge' | 'exempt';

interface Project {
    id: string;
    user_id: string;
    client_id?: string;
    title: string;
    description?: string;
    status: ProjectStatus;
    progress: number | null;
    priority?: 'low' | 'medium' | 'high';
    category?: string;
    color?: string;
    value: number;
    budget: number;
    currency: string;
    billing_type: 'fixed' | 'hourly';
    /** Rate for hourly projects; time entries default to it. */
    hourly_rate?: number | null;
    estimated_hours: number;
    actual_hours: number;
    profit_margin: number;
    tags?: Tag[];
    start_date?: string;
    due_date?: string;
    completed_date?: string | null;
    /** What the fee doesn't cover, shown beside the description (what it does). */
    out_of_scope?: string | null;
    /** Fee that will never be invoiced, settled at closure; with its reason. */
    written_off?: number | null;
    written_off_reason?: string | null;
    created_at: string;
    updated_at: string;
}

/** A dated checkpoint in a project. Tasks belong to it, and it can carry a slice of the fee. */
interface Milestone {
    id: string;
    user_id: string;
    project_id: string;
    title: string;
    due_date: string | null;
    /** The part of the fee billed when it's reached; none for a checkpoint that isn't billed. */
    amount: number | null;
    position: number;
    reached_on: string | null;
    created_at: string;
    updated_at: string;
}

/** Money spent on a project: a cost against its margin, and a line on an invoice when rebillable. */
interface Expense {
    id: string;
    user_id: string;
    project_id: string;
    /** The invoice that rebilled it; set only on rebillable expenses. */
    invoice_id: string | null;
    spent_on: string;
    description: string;
    category: string | null;
    amount: number;
    currency: string;
    rebillable: boolean;
    /** Key in the private `receipts` bucket, `{user_id}/{file}`. */
    receipt_path: string | null;
    created_at: string;
    updated_at: string;
}

/** Something that happened, recorded by the database as it happened. */
interface AppEvent {
    id: string;
    user_id: string;
    occurred_at: string;
    kind: string;
    client_id: string | null;
    project_id: string | null;
    invoice_id: string | null;
    task_id: string | null;
    note_id?: string | null;
    payment_id?: string | null;
    data: Record<string, unknown>;
}

type NoteKind = "call" | "email" | "meeting" | "decision" | "note";

/** A line in the client log: a call, an email, a meeting, a decision, or a plain note. */
interface Note {
    id: string;
    user_id: string;
    client_id: string | null;
    project_id: string | null;
    kind: NoteKind;
    body: string;
    happened_on: string;
    created_at: string;
    updated_at: string;
}

interface Client {
    id: string;
    user_id: string;
    name: string;
    status: ClientStatus;
    company?: string;
    industry?: string;
    email?: string;
    phone?: string;
    website?: string;
    address?: string;
    country?: string;
    vat_number?: string;
    /** New invoices and projects for this client start in this currency. */
    currency?: string | null;
    /** Days to pay; falls back to the profile's terms. */
    payment_terms_days?: number | null;
    tax_treatment?: TaxTreatment;
    total_billed?: number;
    last_contact?: string;
    created_at: string;
    updated_at: string;
}

interface Invoice {
    id: string;
    user_id: string;
    project_id: string;
    /** The milestone this invoice bills, if any. */
    milestone_id?: string | null;
    client_id: string;
    transaction_id?: string;
    code: string;
    line_items?: LineItem[];
    currency: string;
    discount_amount?: number;
    discount_type: 'percent' | 'flat';
    discount_value: number;
    subtotal: number;
    /** One tax line, applied after the discount. */
    tax_label?: string | null;
    tax_rate?: number;
    tax_amount?: number;
    /** Printed under the totals, e.g. a reverse-charge statement. */
    tax_note?: string | null;
    total: number;
    /** Sum of the invoice's payments; the database keeps it in step with them. */
    amount_paid?: number;
    payments?: Payment[];
    status: InvoiceStatus;
    issue_date?: string;
    due_date?: string;
    paid_date?: string | null;
    pdf_url?: string;
    /** First time the invoice became sent. */
    sent_at?: string | null;
    /** Present while a read-only share link is active. */
    share_token?: string | null;
    /** Method of the payment that settled it. */
    payment_method?: PaymentMethod | null;
    reminder_count?: number;
    last_reminded_at?: string | null;
    /** Times it was changed after being sent, and when last. */
    revision?: number;
    revised_at?: string | null;
    notes?: string;
    created_at: string;
    updated_at: string;
}

interface Payment {
    id: string;
    user_id: string;
    invoice_id: string;
    amount: number;
    paid_on: string;
    method?: PaymentMethod | null;
    note?: string | null;
    created_at: string;
}

interface LineItem {
    id: string;
    invoice_id: string;
    position: number;
    description?: string;
    quantity: number;
    unit_price: number;
    total: number;
    tax_rate?: number;
    unit?: string;
    created_at: string;
    updated_at: string;
}

interface PortfolioProject {
    id: string;
    user_id: string;
    title: string;
    description?: string;
    seo_title?: string;
    seo_description?: string;
    slug?: string;
    status: PortfolioProjectStatus;
    technologies?: string[];
    featured?: boolean;
    thumbnail_url?: string;
    live_url?: string;
    view_count: number;
    published_at?: string;
    created_at: string;
}

interface Profile {
    id: string;
    tax_id?: string;
    username: string;
    full_name: string;
    company_name?: string;
    address?: string;
    timezone?: string;
    language?: string;
    avatar_url?: string | null;
    hourly_rate: number;
    currency: string;
    /** Bank or payment instructions printed on every invoice. */
    payment_details?: string | null;
    payment_terms_days?: number | null;
    tax_label?: string | null;
    tax_rate?: number | null;
    reverse_charge_note?: string | null;
    bio?: string | null;
    created_at: string;
    updated_at: string;
    last_seen_at?: string | null;
    previous_seen_at?: string | null;
    notification_preferences?: {
        email: boolean;
        invoice_reminders: boolean;
    }
}

interface Task {
    id: string;
    project_id: string;
    assignee_id?: string;
    parent_task_id?: string;
    priority: 'low' | 'medium' | 'high';
    title: string;
    description: string;
    status: TaskStatus;
    /** Optional: ongoing or not-yet-scheduled work has no due date. */
    due_date: string | null;
    completed_date: string | null;
    is_overdue: boolean;
    estimated_hours: number;
    actual_hours: number;
    /** The milestone this work leads up to. */
    milestone_id: string | null;
    /** A task that has to be finished first. */
    blocked_by: string | null;
    created_at: string;
}

interface Tag {
    id: string;
    name: string;
    color: string;
}

interface TimeEntry {
    id: string;
    project_id: string;
    user_id: string;
    invoice_id?: string | null;
    task_id?: string;
    description?: string;
    hours: number;
    rate: number;
    approved: boolean;
    billable: boolean;
    entry_date: string;
    created_at: string;
}

export type {
    AppEvent,
    Client,
    ClientStatus,
    Expense,
    Invoice,
    InvoiceStatus,
    LineItem,
    Milestone,
    Note,
    NoteKind,
    Payment,
    PaymentMethod,
    PortfolioProject,
    Profile,
    Project,
    ProjectStatus,
    Task,
    TaskStatus,
    TaxTreatment,
    TimeEntry,
};