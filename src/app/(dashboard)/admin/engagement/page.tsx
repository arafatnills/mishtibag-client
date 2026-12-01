"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  createTestimonial,
  deleteContactMessage,
  deleteTestimonial,
  getAdminContactMessages,
  getAdminTestimonials,
  markContactMessageRead,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function AdminEngagementPage() {
  const qc = useQueryClient();
  const [testOpen, setTestOpen] = useState(false);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [content, setContent] = useState("");
  const [rating, setRating] = useState("5");

  const { data: testRes } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: getAdminTestimonials,
  });
  const { data: msgRes } = useQuery({
    queryKey: ["admin-contacts"],
    queryFn: () => getAdminContactMessages(1, 50),
  });

  const testimonials = testRes?.data || [];
  const messages = msgRes?.data || [];

  const { mutate: addTestimonial } = useMutation({
    mutationFn: () =>
      createTestimonial({
        name,
        location: location || undefined,
        content,
        rating: Number(rating) || 5,
      }),
    onSuccess: () => {
      toast.success("রিভিউ যোগ হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
      setTestOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeTestimonial } = useMutation({
    mutationFn: deleteTestimonial,
    onSuccess: () => {
      toast.success("রিভিউ মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    },
  });

  const { mutate: markRead } = useMutation({
    mutationFn: (id: string) => markContactMessageRead(id, true),
    onSuccess: () => {
      toast.success("পঠিত হিসেবে চিহ্নিত হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-contacts"] });
    },
  });

  const { mutate: removeMessage } = useMutation({
    mutationFn: deleteContactMessage,
    onSuccess: () => {
      toast.success("বার্তা মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-contacts"] });
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-subtitle text-foreground">রিভিউ ও গ্রাহক বার্তা</h1>

      <Tabs defaultValue="messages">
        <TabsList>
          <TabsTrigger value="messages">যোগাযোগ বার্তা</TabsTrigger>
          <TabsTrigger value="testimonials">গ্রাহক রিভিউ</TabsTrigger>
        </TabsList>

        <TabsContent value="messages" className="space-y-3 pt-4">
          {messages.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              কোনো বার্তা নেই।
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-border bg-white p-4 shadow-soft flex flex-wrap justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{m.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {m.phone}
                    </span>
                    {!m.isRead && (
                      <Badge className="bg-[#BB020E] text-white">নতুন</Badge>
                    )}
                  </div>
                  {m.subject && (
                    <p className="text-xs font-semibold text-secondary">
                      {m.subject}
                    </p>
                  )}
                  <p className="text-sm text-foreground">{m.message}</p>
                </div>
                <div className="flex gap-2 items-start">
                  {!m.isRead && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markRead(m.id)}
                      className="gap-1"
                    >
                      <Check className="h-3.5 w-3.5" /> পঠিত
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => removeMessage(m.id)}
                    className="text-primary"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="testimonials" className="space-y-4 pt-4">
          <div className="flex justify-end">
            <Button
              onClick={() => setTestOpen(true)}
              className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
            >
              <Plus className="h-4 w-4" />
              নতুন রিভিউ যোগ
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-border bg-white p-4 shadow-soft flex justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="font-bold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.location}</p>
                  <p className="text-sm pt-1">{t.content}</p>
                </div>
                <Button
                  size="icon-sm"
                  variant="outline"
                  onClick={() => removeTestimonial(t.id)}
                  className="text-primary shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={testOpen} onOpenChange={setTestOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>নতুন রিভিউ যোগ</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTestimonial();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label>গ্রাহকের নাম *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>এলাকা</Label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>রেটিং (১-৫)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>মতামত *</Label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-primary hover:bg-brand-red-dark text-white"
            >
              সংরক্ষণ করুন
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
