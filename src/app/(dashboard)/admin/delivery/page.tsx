"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createDeliveryZone,
  deleteDeliveryZone,
  getAdminDeliveryZones,
  getAdminDistricts,
  updateDistrictDelivery,
} from "@/api";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { DeliverySlotsTab } from "@/components/admin/DeliverySlotsTab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, SearchInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { useFeatureFlag } from "@/providers/site-config.provider";
import { getErrorMessage } from "@/utils/getErrorMessage";

function AdminDeliveryContent() {
  const qc = useQueryClient();
  const { t, pick, formatPrice, formatNumber } = useTranslation();
  const { getParam, getNumParam, setParams } = useUrlFilters();
  const deliverySlotsEnabled = useFeatureFlag("deliverySlots");
  const activeTab =
    deliverySlotsEnabled && getParam("tab", "zones") === "slots"
      ? "slots"
      : "zones";

  const urlSearch = getParam("search", "");
  const page = getNumParam("page", 1, 1, 1000);
  const zonePage = getNumParam("zonePage", 1, 1, 1000);
  const [distSearchInput, setDistSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(distSearchInput, 400);

  useEffect(() => {
    setDistSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      setParams({ search: debouncedSearch });
    }
  }, [debouncedSearch, urlSearch, setParams]);

  const [zoneOpen, setZoneOpen] = useState(false);
  const [zoneName, setZoneName] = useState("");
  const [zoneNameEn, setZoneNameEn] = useState("");
  const [zoneCharge, setZoneCharge] = useState("100");

  const { data: allZonesRes } = useQuery({
    queryKey: ["admin-delivery-zones-all"],
    queryFn: () => getAdminDeliveryZones({ limit: 50 }),
  });
  const { data: zonesRes } = useQuery({
    queryKey: ["admin-delivery-zones", zonePage],
    queryFn: () =>
      getAdminDeliveryZones({
        page: zonePage,
        limit: PAGINATION_LIMITS.ADMIN_DELIVERY_ZONES,
      }),
    placeholderData: keepPreviousData,
  });
  const { data: distRes } = useQuery({
    queryKey: [
      "admin-districts",
      {
        page,
        limit: PAGINATION_LIMITS.ADMIN_DELIVERY_DISTRICTS,
        search: urlSearch,
      },
    ],
    queryFn: () =>
      getAdminDistricts({
        page,
        limit: PAGINATION_LIMITS.ADMIN_DELIVERY_DISTRICTS,
        search: urlSearch.trim() || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const zones = zonesRes?.data || [];
  const zonesMeta = zonesRes?.meta;
  const allZones = allZonesRes?.data || zones;
  const districts = distRes?.data || [];
  const distMeta = distRes?.meta;

  useEffect(() => {
    if (distMeta && distMeta.totalPages >= 1 && page > distMeta.totalPages) {
      setParams({ page: distMeta.totalPages }, { resetPage: false });
    }
  }, [distMeta, page, setParams]);

  useEffect(() => {
    if (
      zonesMeta &&
      zonesMeta.totalPages >= 1 &&
      zonePage > zonesMeta.totalPages
    ) {
      setParams({ zonePage: zonesMeta.totalPages }, { resetPage: false });
    }
  }, [zonesMeta, zonePage, setParams]);

  const { mutate: addZone } = useMutation({
    mutationFn: () =>
      createDeliveryZone({
        name: zoneName,
        nameEn: zoneNameEn.trim() || undefined,
        charge: Number(zoneCharge),
        isActive: true,
      }),
    onSuccess: () => {
      toast.success(t("common.create"));
      qc.invalidateQueries({ queryKey: ["admin-delivery-zones"] });
      setZoneOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeZone } = useMutation({
    mutationFn: deleteDeliveryZone,
    onSuccess: () => {
      toast.success(t("common.delete"));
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
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["districts"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-7">
      <AdminPageHeader
        title={t("admin.delivery.title")}
        description={t("admin.delivery.subtitle")}
        actions={
          activeTab === "zones" ? (
            <Button
              onClick={() => {
                setZoneName("");
                setZoneNameEn("");
                setZoneOpen(true);
              }}
              className="w-full gap-2 sm:w-auto"
            >
              <Plus className="size-4" />
              {t("admin.delivery.addZone")}
            </Button>
          ) : null
        }
      />

      {deliverySlotsEnabled ? (
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            setParams({ tab: v === "slots" ? "slots" : "" })
          }
        >
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl p-1 sm:w-auto">
            <TabsTrigger value="zones" className="min-h-10 flex-1 sm:flex-none">
              {t("admin.delivery.tabZones")}
            </TabsTrigger>
            <TabsTrigger value="slots" className="min-h-10 flex-1 sm:flex-none">
              {t("admin.delivery.tabSlots")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="slots" className="pt-4">
            <DeliverySlotsTab />
          </TabsContent>
        </Tabs>
      ) : null}

      {activeTab === "zones" && (
        <>
          {/* Zones: Mobile Cards + Desktop Table */}
          <div className="space-y-3 md:hidden">
            {zones.map((z) => (
              <div
                key={z.id}
                className="flex items-center justify-between gap-3 rounded-card border border-border bg-white p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-bold">{pick(z.name, z.nameEn)}</p>
                    {z.isDefault && <Badge>Default</Badge>}
                  </div>
                  <p className="text-sm font-bold text-primary">
                    {formatPrice(z.charge)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Districts: {formatNumber(z._count?.districts || 0)}
                  </p>
                </div>
                {!z.isDefault && (
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={t("common.delete")}
                    onClick={() => removeZone(z.id)}
                    className="text-destructive hover:bg-brand-red-tint"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-brand-mint/70">
                  <TableRow>
                    <TableHead>Zone</TableHead>
                    <TableHead>{t("common.deliveryCharge")}</TableHead>
                    <TableHead>Districts</TableHead>
                    <TableHead>Default</TableHead>
                    <TableHead className="text-right">
                      {t("common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {zones.map((z) => (
                    <TableRow key={z.id} className="hover:bg-muted/30">
                      <TableCell className="font-bold">
                        {pick(z.name, z.nameEn)}
                      </TableCell>
                      <TableCell className="font-bold text-primary">
                        {formatPrice(z.charge)}
                      </TableCell>
                      <TableCell>
                        {formatNumber(z._count?.districts || 0)}
                      </TableCell>
                      <TableCell>
                        {z.isDefault && <Badge>Default</Badge>}
                      </TableCell>
                      <TableCell className="text-right">
                        {!z.isDefault && (
                          <Button
                            size="icon-sm"
                            variant="outline"
                            aria-label={t("common.delete")}
                            onClick={() => removeZone(z.id)}
                            className="text-destructive hover:bg-brand-red-tint"
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <PaginationNav
              page={zonesMeta?.page ?? zonePage}
              totalPages={zonesMeta?.totalPages ?? 0}
              pageParamKey="zonePage"
            />
          </div>

          {/* Districts Override */}
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-bold leading-[1.35] text-foreground">
                {t("admin.delivery.districtsTitle")}
              </h2>
              <SearchInput
                wrapperClassName="sm:w-64"
                placeholder={t("admin.delivery.searchDistrict")}
                value={distSearchInput}
                onChange={(e) => setDistSearchInput(e.target.value)}
              />
            </div>

            {/* Mobile Districts Card List */}
            <div className="space-y-3 md:hidden">
              {districts.map((d) => (
                <div
                  key={d.id}
                  className="space-y-3 rounded-card border border-border bg-white p-4"
                >
                  <div>
                    <p className="font-bold">
                      {pick(d.nameBn, d.nameEn)} ({d.nameEn})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {pick(d.divisionBn, d.divisionEn)}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Zone</Label>
                      <Select
                        value={d.deliveryZoneId || ""}
                        onValueChange={(val) =>
                          updateDist({
                            districtId: d.id,
                            deliveryZoneId: val,
                          })
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {allZones.map((z) => (
                            <SelectItem key={z.id} value={z.id}>
                              {pick(z.name, z.nameEn)} ({formatPrice(z.charge)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Override (৳)</Label>
                      <Input
                        type="number"
                        placeholder="Default"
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
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Districts Table */}
            <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
              <Table>
                <TableHeader className="bg-brand-mint">
                  <TableRow>
                    <TableHead>District</TableHead>
                    <TableHead>Division</TableHead>
                    <TableHead>Zone</TableHead>
                    <TableHead>Override (৳)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {districts.map((d) => (
                    <TableRow key={d.id} className="hover:bg-muted/30">
                      <TableCell className="font-bold">
                        {pick(d.nameBn, d.nameEn)} ({d.nameEn})
                      </TableCell>
                      <TableCell>{pick(d.divisionBn, d.divisionEn)}</TableCell>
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
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {zones.map((z) => (
                              <SelectItem key={z.id} value={z.id}>
                                {pick(z.name, z.nameEn)} (
                                {formatPrice(z.charge)})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          className="w-28"
                          placeholder="Default"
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
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <PaginationNav
              page={distMeta?.page ?? page}
              totalPages={distMeta?.totalPages ?? 0}
            />
          </div>

          <Dialog open={zoneOpen} onOpenChange={setZoneOpen}>
            <DialogContent className="bg-white sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t("admin.delivery.addZone")}</DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addZone();
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label>{t("admin.delivery.zoneNameBn")}</Label>
                  <Input
                    value={zoneName}
                    onChange={(e) => setZoneName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("admin.delivery.zoneNameEn")}</Label>
                  <Input
                    value={zoneNameEn}
                    onChange={(e) => setZoneNameEn(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("common.deliveryCharge")} (৳) *</Label>
                  <Input
                    type="number"
                    value={zoneCharge}
                    onChange={(e) => setZoneCharge(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  {t("common.create")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}

export default function AdminDeliveryPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={5} />}>
      <AdminDeliveryContent />
    </Suspense>
  );
}
