"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Eye,
  MessageCircle,
  Phone,
  Printer,
  Search,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  getAdminOrderById,
  getAdminOrders,
  updateOrderPaymentStatus,
  updateOrderStatus,
  verifyBkashPayment,
} from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatBDT,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  toBanglaDigits,
} from "@/lib/format";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderStatus | "">("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | "">("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "">("");
  const [page, setPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [
      "admin-orders",
      { page, search, orderStatus, paymentStatus, paymentMethod },
    ],
    queryFn: () =>
      getAdminOrders({
        page,
        limit: 15,
        search: search.trim() || undefined,
        orderStatus,
        paymentStatus,
        paymentMethod,
      }),
  });

  const { data: detailRes, isLoading: isDetailLoading } = useQuery({
    queryKey: ["admin-order-detail", selectedOrderId],
    queryFn: () => getAdminOrderById(selectedOrderId!),
    enabled: Boolean(selectedOrderId),
  });

  const orders = data?.data || [];
  const meta = data?.meta;
  const orderDetail = detailRes?.data?.order;

  const invalidateOrders = () => {
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
    qc.invalidateQueries({ queryKey: ["admin-order-detail"] });
    qc.invalidateQueries({ queryKey: ["admin-analytics"] });
  };

  const { mutate: changeStatus, isPending: isUpdatingStatus } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      updateOrderStatus(id, { orderStatus: status }),
    onSuccess: () => {
      toast.success("অর্ডার স্ট্যাটাস আপডেট হয়েছে");
      invalidateOrders();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: changePaymentStatus } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PaymentStatus }) =>
      updateOrderPaymentStatus(id, { paymentStatus: status }),
    onSuccess: () => {
      toast.success("পেমেন্ট স্ট্যাটাস আপডেট হয়েছে");
      invalidateOrders();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: verifyBkash } = useMutation({
    mutationFn: ({
      paymentId,
      status,
    }: {
      paymentId: string;
      status: "PAID" | "FAILED";
    }) => verifyBkashPayment(paymentId, { status }),
    onSuccess: () => {
      toast.success("বিকাশ পেমেন্ট যাচাই আপডেট হয়েছে");
      invalidateOrders();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-subtitle text-foreground">অর্ডার ব্যবস্থাপনা</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          সকল অর্ডার ফিল্টার করুন, বিকাশ TrxID যাচাই করুন এবং ইনভয়েস প্রিন্ট করুন
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-white p-4 rounded-2xl border border-border">
        <div className="relative lg:col-span-2">
          <Input
            placeholder="অর্ডার নম্বর, ফোন বা নাম খুঁজুন..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pr-8 rounded-xl border-border"
          />
          <Search className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5" />
        </div>

        <Select
          value={orderStatus || "ALL"}
          onValueChange={(v) => {
            setOrderStatus(v === "ALL" ? "" : (v as OrderStatus));
            setPage(1);
          }}
        >
          <SelectTrigger className="rounded-xl border-border">
            <SelectValue placeholder="অর্ডার স্ট্যাটাস" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">সব অর্ডার স্ট্যাটাস</SelectItem>
            {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((s) => (
              <SelectItem key={s} value={s}>
                {ORDER_STATUS_LABELS[s].bn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={paymentStatus || "ALL"}
          onValueChange={(v) => {
            setPaymentStatus(v === "ALL" ? "" : (v as PaymentStatus));
            setPage(1);
          }}
        >
          <SelectTrigger className="rounded-xl border-border">
            <SelectValue placeholder="পেমেন্ট স্ট্যাটাস" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">সব পেমেন্ট স্ট্যাটাস</SelectItem>
            {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map(
              (s) => (
                <SelectItem key={s} value={s}>
                  {PAYMENT_STATUS_LABELS[s].bn}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>

        <Select
          value={paymentMethod || "ALL"}
          onValueChange={(v) => {
            setPaymentMethod(v === "ALL" ? "" : (v as PaymentMethod));
            setPage(1);
          }}
        >
          <SelectTrigger className="rounded-xl border-border">
            <SelectValue placeholder="পেমেন্ট মাধ্যম" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">সব মাধ্যম</SelectItem>
            <SelectItem value="COD">COD</SelectItem>
            <SelectItem value="BKASH">bKash</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>অর্ডার নম্বর</TableHead>
              <TableHead>গ্রাহক</TableHead>
              <TableHead>জেলা / থানা</TableHead>
              <TableHead>মোট</TableHead>
              <TableHead>পেমেন্ট</TableHead>
              <TableHead>স্ট্যাটাস</TableHead>
              <TableHead className="text-right">অ্যাকশন</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  লোড হচ্ছে...
                </TableCell>
              </TableRow>
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-8 text-muted-foreground"
                >
                  কোনো অর্ডার পাওয়া যায়নি।
                </TableCell>
              </TableRow>
            ) : (
              orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-bold text-primary">
                    {o.orderNumber}
                    <div className="text-[11px] font-normal text-muted-foreground">
                      {new Date(o.createdAt).toLocaleDateString("bn-BD")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold">{o.customerName}</div>
                    <div className="text-xs text-muted-foreground">
                      {o.phone}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {o.districtName}, {o.thanaName}
                  </TableCell>
                  <TableCell className="font-bold">
                    {formatBDT(o.grandTotal)}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge
                        className={PAYMENT_STATUS_LABELS[o.paymentStatus].color}
                      >
                        {o.paymentMethod} ·{" "}
                        {PAYMENT_STATUS_LABELS[o.paymentStatus].bn}
                      </Badge>
                      {o.payment?.trxId && (
                        <div className="text-[11px] font-mono text-muted-foreground">
                          TrxID: {o.payment.trxId}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="plain"
                      className={ORDER_STATUS_LABELS[o.orderStatus].color}
                    >
                      {ORDER_STATUS_LABELS[o.orderStatus].bn}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedOrderId(o.id)}
                      className="rounded-xl gap-1"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      বিস্তারিত
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            আগের
          </Button>
          <span className="py-2 px-3 text-sm">
            {toBanglaDigits(meta.page)} / {toBanglaDigits(meta.totalPages)}
          </span>
          <Button
            variant="outline"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            পরের
          </Button>
        </div>
      )}

      {/* Order Detail & Invoice Dialog */}
      <Dialog
        open={Boolean(selectedOrderId)}
        onOpenChange={(open) => !open && setSelectedOrderId(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-6">
              <span>অর্ডার বিবরণ: {orderDetail?.orderNumber}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => window.print()}
                className="no-print gap-1.5 rounded-xl"
              >
                <Printer className="h-4 w-4" />
                ইনভয়েস প্রিন্ট
              </Button>
            </DialogTitle>
          </DialogHeader>

          {isDetailLoading || !orderDetail ? (
            <div className="py-8 text-center">লোড হচ্ছে...</div>
          ) : (
            <div className="space-y-5 text-sm">
              {/* Customer & Quick Actions */}
              <div className="rounded-xl bg-muted p-4 flex flex-wrap justify-between gap-4 border border-border">
                <div className="space-y-1">
                  <p className="font-bold text-base">
                    {orderDetail.customerName}
                  </p>
                  <p>{orderDetail.phone}</p>
                  <p className="text-muted-foreground">
                    {orderDetail.address}, {orderDetail.thanaName},{" "}
                    {orderDetail.districtName}
                  </p>
                  {orderDetail.deliveryNote && (
                    <p className="text-xs text-[#882D04]">
                      নোট: {orderDetail.deliveryNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 items-start no-print">
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="rounded-xl gap-1"
                  >
                    <a href={`tel:${orderDetail.phone}`}>
                      <Phone className="h-3.5 w-3.5" />
                      কল
                    </a>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="rounded-xl gap-1 text-secondary"
                  >
                    <a
                      href={`https://wa.me/88${orderDetail.phone}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </Button>
                </div>
              </div>

              {/* Status & bKash Verification Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 no-print">
                <div className="space-y-1.5">
                  <p className="font-bold text-xs text-muted-foreground">
                    অর্ডার স্ট্যাটাস পরিবর্তন
                  </p>
                  <Select
                    disabled={isUpdatingStatus}
                    value={orderDetail.orderStatus}
                    onValueChange={(v) =>
                      changeStatus({
                        id: orderDetail.id,
                        status: v as OrderStatus,
                      })
                    }
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(
                        (s) => (
                          <SelectItem key={s} value={s}>
                            {ORDER_STATUS_LABELS[s].bn}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <p className="font-bold text-xs text-muted-foreground">
                    পেমেন্ট স্ট্যাটাস পরিবর্তন
                  </p>
                  <Select
                    value={orderDetail.paymentStatus}
                    onValueChange={(v) =>
                      changePaymentStatus({
                        id: orderDetail.id,
                        status: v as PaymentStatus,
                      })
                    }
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(
                        Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]
                      ).map((s) => (
                        <SelectItem key={s} value={s}>
                          {PAYMENT_STATUS_LABELS[s].bn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {orderDetail.payment?.method === "BKASH" && (
                <div className="rounded-xl border border-pink-200 bg-pink-50/60 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#E2136E]">
                      বিকাশ তথ্য — প্রেরক: {orderDetail.payment.senderNumber}
                    </p>
                    <p className="font-mono text-xs">
                      TrxID: <strong>{orderDetail.payment.trxId}</strong> |
                      পরিমাণ: {formatBDT(orderDetail.payment.amount)}
                    </p>
                  </div>
                  {orderDetail.payment.status === "PENDING_VERIFICATION" && (
                    <div className="flex gap-2 no-print">
                      <Button
                        size="sm"
                        onClick={() =>
                          verifyBkash({
                            paymentId: orderDetail.payment!.id,
                            status: "PAID",
                          })
                        }
                        className="rounded-xl bg-[#2D620B] hover:bg-[#234818] text-white gap-1"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        ভেরিফাই (PAID)
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          verifyBkash({
                            paymentId: orderDetail.payment!.id,
                            status: "FAILED",
                          })
                        }
                        className="rounded-xl gap-1"
                      >
                        <XCircle className="h-4 w-4" />
                        বাতিল (FAILED)
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Items Table */}
              <div className="rounded-xl border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>পণ্য</TableHead>
                      <TableHead>দর</TableHead>
                      <TableHead>পরিমাণ</TableHead>
                      <TableHead className="text-right">মোট</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orderDetail.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="font-semibold">
                            {item.productNameBn}
                          </div>
                          {item.variantName && (
                            <div className="text-xs text-muted-foreground">
                              {item.variantName}
                            </div>
                          )}
                          {item.freeQuantity > 0 && (
                            <Badge className="mt-1 bg-[#EAF4E4] text-secondary">
                              +{toBanglaDigits(item.freeQuantity)} ফ্রি
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{formatBDT(item.unitPrice)}</TableCell>
                        <TableCell>{toBanglaDigits(item.quantity)}</TableCell>
                        <TableCell className="text-right font-bold">
                          {formatBDT(item.lineTotal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-1 text-right">
                <p>সাবটোটাল: {formatBDT(orderDetail.subtotal)}</p>
                {orderDetail.discount > 0 && (
                  <p className="text-secondary">
                    কুপন ছাড় ({orderDetail.couponCode}): -
                    {formatBDT(orderDetail.discount)}
                  </p>
                )}
                <p>ডেলিভারি চার্জ: {formatBDT(orderDetail.deliveryCharge)}</p>
                <p className="text-lg font-extrabold text-primary">
                  সর্বমোট: {formatBDT(orderDetail.grandTotal)}
                </p>
              </div>

              <Separator />

              {/* Timeline */}
              <div className="space-y-2 no-print">
                <p className="font-bold">অর্ডার হিস্ট্রি</p>
                {(orderDetail.statusHistory || []).map((h) => (
                  <div
                    key={h.id}
                    className="text-xs text-muted-foreground flex justify-between border-b border-border/50 pb-1"
                  >
                    <span>
                      {h.note} ({h.changedBy || "System"})
                    </span>
                    <span>{new Date(h.createdAt).toLocaleString("bn-BD")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
