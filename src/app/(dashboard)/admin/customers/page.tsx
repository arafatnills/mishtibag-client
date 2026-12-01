"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye, Search } from "lucide-react";
import { useState } from "react";
import { getAdminCustomerOrders, getAdminCustomers } from "@/api";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBDT, ORDER_STATUS_LABELS, toBanglaDigits } from "@/lib/format";

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers", search],
    queryFn: () =>
      getAdminCustomers({ search: search.trim() || undefined, limit: 50 }),
  });

  const { data: ordersRes } = useQuery({
    queryKey: ["admin-customer-orders", selectedPhone],
    queryFn: () => getAdminCustomerOrders(selectedPhone!),
    enabled: Boolean(selectedPhone),
  });

  const customers = data?.data || [];
  const customerOrders = ordersRes?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-subtitle text-foreground">গ্রাহক তালিকা</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            অর্ডার থেকে স্বয়ংক্রিয়ভাবে সংগৃহীত গ্রাহকদের তালিকা
          </p>
        </div>
        <div className="relative w-64">
          <Input
            placeholder="নাম, ফোন বা জেলা খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pr-8 rounded-xl bg-white"
          />
          <Search className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5" />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>নাম</TableHead>
              <TableHead>ফোন</TableHead>
              <TableHead>ঠিকানা</TableHead>
              <TableHead>মোট অর্ডার</TableHead>
              <TableHead>মোট খরচ</TableHead>
              <TableHead className="text-right">ইতিহাস</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  লোড হচ্ছে...
                </TableCell>
              </TableRow>
            ) : customers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-muted-foreground"
                >
                  কোনো গ্রাহক পাওয়া যায়নি।
                </TableCell>
              </TableRow>
            ) : (
              customers.map((c) => (
                <TableRow key={c.phone}>
                  <TableCell className="font-bold">{c.customerName}</TableCell>
                  <TableCell>{c.phone}</TableCell>
                  <TableCell>
                    {c.thanaName}, {c.districtName}
                  </TableCell>
                  <TableCell>{toBanglaDigits(c.totalOrders)}টি</TableCell>
                  <TableCell className="font-bold text-primary">
                    {formatBDT(c.totalSpent)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedPhone(c.phone)}
                      className="gap-1 rounded-xl"
                    >
                      <Eye className="h-3.5 w-3.5" /> অর্ডার দেখুন
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={Boolean(selectedPhone)}
        onOpenChange={(o) => !o && setSelectedPhone(null)}
      >
        <DialogContent className="bg-white max-w-xl">
          <DialogHeader>
            <DialogTitle>গ্রাহকের অর্ডারসমূহ ({selectedPhone})</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {customerOrders.map((o) => (
              <div
                key={o.id}
                className="rounded-xl border border-border p-3 flex justify-between items-center text-sm"
              >
                <div>
                  <p className="font-bold text-primary">{o.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(o.createdAt).toLocaleDateString("bn-BD")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="plain"
                    className={ORDER_STATUS_LABELS[o.orderStatus].color}
                  >
                    {ORDER_STATUS_LABELS[o.orderStatus].bn}
                  </Badge>
                  <span className="font-bold">{formatBDT(o.grandTotal)}</span>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
