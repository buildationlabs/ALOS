import { createClient } from "@/utils/supabase/server";
import { getUserProfile } from "@/lib/getUserProfile";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import {
    Download,
    Send,
    CheckCircle,
    XCircle,
    Printer
} from "lucide-react";
import Link from "next/link";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const supabase = await createClient();
    const profile = await getUserProfile();

    if (!profile) redirect("/login");
    // Secure access
    if (!["managing_partner", "admin"].includes(profile.role)) {
        redirect("/dashboard");
    }

    const { data: invoice } = await supabase
        .from("invoices")
        .select("*, cases(client_name, case_type, jurisdiction)")
        .eq("id", id)
        .single();

    if (!invoice) notFound();

    // Parse line items safely
    const lineItems = Array.isArray(invoice.line_items) ? invoice.line_items : [];

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Header / Actions */}
            <div className="flex md:items-center md:justify-between flex-col md:flex-row gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <Link href="/billing" className="text-sm text-gray-500 hover:text-gray-900">
                            ← Back to Billing
                        </Link>
                        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${invoice.status === 'paid' ? 'bg-green-50 text-green-700 ring-green-600/20' :
                                invoice.status === 'sent' ? 'bg-blue-50 text-blue-700 ring-blue-600/10' :
                                    'bg-yellow-50 text-yellow-800 ring-yellow-600/20'
                            }`}>
                            {invoice.status.toUpperCase()}
                        </span>
                    </div>
                    <h1 className="mt-2 text-3xl font-bold text-gray-900">Invoice #{invoice.id.slice(0, 8)}</h1>
                    <p className="text-sm text-gray-500">
                        Generated on {format(new Date(invoice.created_at), "PPP")} • Due {invoice.due_date ? format(new Date(invoice.due_date), "PPP") : "N/A"}
                    </p>
                </div>
                <div className="flex gap-3">
                    <button className="inline-flex items-center gap-x-1.5 rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50">
                        <Printer className="-ml-0.5 h-4 w-4 text-gray-400" aria-hidden="true" />
                        Print
                    </button>
                    {invoice.status === 'draft' && (
                        <form action={async () => {
                            "use server";
                            const supabase = await createClient();
                            await supabase.from("invoices").update({ status: 'sent', sent_at: new Date().toISOString() }).eq("id", id);

                            // Log email
                            await supabase.from("email_logs").insert({
                                recipient_email: "client@example.com", // Mock
                                recipient_name: invoice.client_name,
                                subject: `Invoice #${invoice.id.slice(0, 8)} from ALOS Legal`,
                                body: `Please find attached invoice for $${invoice.amount}.`,
                                email_type: "invoice_sent",
                                status: "sent",
                                invoice_id: invoice.id
                            });
                            redirect(`/billing/${id}`);
                        }}>
                            <button type="submit" className="inline-flex items-center gap-x-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark">
                                <Send className="-ml-0.5 h-4 w-4" aria-hidden="true" />
                                Send to Client
                            </button>
                        </form>
                    )}
                    {invoice.status === 'sent' && (
                        <form action={async () => {
                            "use server";
                            const supabase = await createClient();
                            await supabase.from("invoices").update({ status: 'paid', paid_at: new Date().toISOString() }).eq("id", id);
                            redirect(`/billing/${id}`);
                        }}>
                            <button type="submit" className="inline-flex items-center gap-x-1.5 rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500">
                                <CheckCircle className="-ml-0.5 h-4 w-4" aria-hidden="true" />
                                Mark Paid
                            </button>
                        </form>
                    )}
                </div>
            </div>

            {/* Invoice Paper */}
            <div className="bg-white shadow-lg rounded-lg border border-gray-200 overflow-hidden print:shadow-none print:border-none">
                <div className="p-8 md:p-12">
                    {/* Header */}
                    <div className="flex justify-between border-b border-gray-100 pb-8 mb-8">
                        <div>
                            <div className="h-8 w-8 bg-primary rounded-lg mb-4"></div> {/* Logo Placeholder */}
                            <h2 className="text-lg font-semibold text-gray-900">ALOS Legal Firm</h2>
                            <p className="text-sm text-gray-500">123 Justice Blvd, Suite 400</p>
                            <p className="text-sm text-gray-500">New York, NY 10001</p>
                        </div>
                        <div className="text-right">
                            <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider mb-1">Bill To</h3>
                            <p className="text-lg font-bold text-gray-900">{invoice.client_name}</p>
                            <p className="text-sm text-gray-500">{invoice.cases?.case_type} Matter</p>
                            <p className="text-sm text-gray-500">{invoice.cases?.jurisdiction}</p>
                        </div>
                    </div>

                    {/* Line Items */}
                    <table className="w-full text-left">
                        <thead>
                            <tr>
                                <th className="pb-4 text-sm font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">Service / Description</th>
                                <th className="pb-4 text-sm font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100 text-right">Date</th>
                                <th className="pb-4 text-sm font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {lineItems.map((item: any, idx: number) => (
                                <tr key={idx}>
                                    <td className="py-4">
                                        <p className="text-sm font-medium text-gray-900">{item.description}</p>
                                        <p className="text-xs text-gray-500 capitalize">{item.activity_type} Activity</p>
                                    </td>
                                    <td className="py-4 text-sm text-gray-500 text-right">
                                        {item.date ? format(new Date(item.date), "MMM d") : "-"}
                                    </td>
                                    <td className="py-4 text-sm font-medium text-gray-900 text-right">
                                        ${Number(item.amount).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={2} className="pt-8 text-right font-semibold text-gray-900">Total Due</td>
                                <td className="pt-8 text-right text-2xl font-bold text-primary">
                                    ${Number(invoice.amount).toLocaleString()}
                                </td>
                            </tr>
                        </tfoot>
                    </table>

                    {/* Footer */}
                    <div className="mt-12 pt-8 border-t border-gray-100 text-center">
                        <p className="text-sm text-gray-500">Thank you for your business. Payment is due within 30 days.</p>
                        <p className="text-xs text-gray-400 mt-2">ALOS Automated Billing System • Generated {format(new Date(invoice.created_at), "PPP p")}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
