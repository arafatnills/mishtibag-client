"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  createDeliveryZone,
  deleteDeliveryZone,
  getAdminDeliveryZones,
  getDistricts,
  updateDistrictDelivery,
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBDT, toBanglaDigits } from "@/lib/format";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function AdminDeliveryPage() {
  const qc = useQueryClient();
  const [zoneOpen, setZoneOpen] = useState(false);
  const [zoneName, setZoneName] = useState("");
  const [zoneCharge, setZoneCharge] = useState("100");
  const [distSearch, setDistSearch] = useState("");

  const { data: zonesRes } = useQuery({
    queryKey: ["admin-delivery-zones"],
    queryFn: getAdminDeliveryZones,
  });
  const { data: distRes } = useQuery({
    queryKey: ["districts", distSearch],
    queryFn: () => getDistricts(distSearch || undefined),
  });

  const zones = zonesRes?.data || [];
  const districts = distRes?.data || [];

  const { mutate: addZone } = useMutation({
    mutationFn: () =>
      createDeliveryZone({
        name: zoneName,
        charge: Number(zoneCharge),
        isActive: true,
      }),
    onSuccess: () => {
      toast.success("ডেলিভারি জোন যোগ হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-delivery-zones"] });
      setZoneOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeZone } = useMutation({
    mutationFn: deleteDeliveryZone,
    onSuccess: () => {
      toast.success("জোন মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-delivery-zones"] });
    },
  });

  const { mutate: updateDist } = useMutation({
    mutationFn: ({
      districtId,
      deliveryZoneId,
      deliveryChargeOverride,
    }: {
      districtId: number;
      deliveryZoneId?: string | null;
      deliveryChargeOverride?: number | null;
    }) =>
      updateDistrictDelivery(districtId, {
        deliveryZoneId,
        deliveryChargeOverride,
      }),
    onSuccess: () => {
      toast.success("জেলার ডেলিভারি চার্জ আপডেট হয়েছে");
      qc.invalidateQueries({ queryKey: ["districts"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-subtitle text-foreground">ডেলিভারি চার্জ ব্যবস্থাপনা</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            জোন ভিত্তিক এবং জেলা ভিত্তিক ডেলিভারি চার্জ নির্ধারণ করুন
          </p>
        </div>
        <Button
          onClick={() => setZoneOpen(true)}
          className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
        >
          <Plus className="h-4 w-4" />
          নতুন জোন
        </Button>
      </div>

      {/* Zones */}
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>জোন</TableHead>
              <TableHead>চার্জ</TableHead>
              <TableHead>জেলা সংখ্যা</TableHead>
              <TableHead>ডিফল্ট</TableHead>
              <TableHead className="text-right">অ্যাকশন</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {zones.map((z) => (
              <TableRow key={z.id}>
                <TableCell className="font-bold">{z.name}</TableCell>
                <TableCell className="font-bold text-primary">
                  {formatBDT(z.charge)}
                </TableCell>
                <TableCell>
                  {toBanglaDigits(z._count?.districts || 0)}
                </TableCell>
                <TableCell>{z.isDefault && <Badge>ডিফল্ট</Badge>}</TableCell>
                <TableCell className="text-right">
                  {!z.isDefault && (
                    <Button
                      size="icon-sm"
                      variant="outline"
                      onClick={() => removeZone(z.id)}
                      className="text-primary"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Districts Override */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground">
            জেলা অনুযায়ী জোন ও চার্জ (৬৪ জেলা)
          </h2>
          <div className="relative w-64">
            <Input
              placeholder="জেলা খুঁজুন..."
              value={distSearch}
              onChange={(e) => setDistSearch(e.target.value)}
              className="pr-8 rounded-xl bg-white"
            />
            <Search className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5" />
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft max-h-[500px] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>জেলা</TableHead>
                <TableHead>বিভাগ</TableHead>
                <TableHead>জোন</TableHead>
                <TableHead>কাস্টম ওভাররাইড (৳)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {districts.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-bold">
                    {d.nameBn} ({d.nameEn})
                  </TableCell>
                  <TableCell>{d.divisionBn}</TableCell>
                  <TableCell>
                    <Select
                      value={d.deliveryZoneId || ""}
                      onValueChange={(val) =>
                        updateDist({
                          districtId: d.id,
                          deliveryZoneId: val,
                        })
                      }
                    >
                      <SelectTrigger className="w-56">
                        <SelectValue placeholder="জোন বাছাই" />
                      </SelectTrigger>
                      <SelectContent>
                        {zones.map((z) => (
                          <SelectItem key={z.id} value={z.id}>
                            {z.name} ({formatBDT(z.charge)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        className="w-28"
                        placeholder="ডিফল্ট"
                        defaultValue={d.deliveryChargeOverride ?? ""}
                        onBlur={(e) => {
                          const raw = e.target.value.trim();
                          const nextVal = raw === "" ? null : Number(raw);
                          if (nextVal !== d.deliveryChargeOverride) {
                            updateDist({
                              districtId: d.id,
                              deliveryChargeOverride: nextVal,
                            });
                          }
                        }}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={zoneOpen} onOpenChange={setZoneOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>নতুন ডেলিভারি জোন</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addZone();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label>জোনের নাম *</Label>
              <Input
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>ডেলিভারি চার্জ (৳) *</Label>
              <Input
                type="number"
                value={zoneCharge}
                onChange={(e) => setZoneCharge(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-primary hover:bg-brand-red-dark text-white"
            >
              তৈরি করুন
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
