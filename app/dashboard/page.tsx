"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar, Copy, Trash2, RefreshCw, Plus, ExternalLink, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface CalendarItem {
  id: string;
  databaseName: string;
  icsToken: string;
  datePropertyName: string;
  syncEnabled: boolean;
  lastSyncedAt: string;
  createdAt: string;
}

export default function DashboardPage() {
  const [calendars, setCalendars] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedCalendar, setSelectedCalendar] = useState<CalendarItem | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchCalendars();
  }, []);

  async function fetchCalendars() {
    try {
      const res = await fetch("/api/calendars");
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        throw new Error(data.error);
      }

      setCalendars(data.calendars || []);
    } catch (error) {
      toast.error("获取日历列表失败");
    } finally {
      setLoading(false);
    }
  }

  async function deleteCalendar(id: string) {
    try {
      const res = await fetch(`/api/calendars?id=${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("删除失败");
      }

      setCalendars(calendars.filter((c) => c.id !== id));
      setSelectedCalendar(null);
      toast.success("日历已删除");
    } catch (error) {
      toast.error("删除失败");
    }
  }

  function getIcsUrl(token: string): string {
    return `${window.location.origin}/api/ics/${token}.ics`;
  }

  async function copyToClipboard(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("已复制到剪贴板");
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast.error("复制失败");
    }
  }

  function formatDate(dateStr: string): string {
    if (!dateStr) return "从未同步";
    return new Date(dateStr).toLocaleString("zh-CN");
  }

  if (loading) {
    return (
      <div className="min-h-screen p-4 md:p-8 bg-gradient-to-b from-background to-muted">
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gradient-to-b from-background to-muted">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">我的日历</h1>
            <p className="text-muted-foreground">
              管理您的 Notion 日历同步
            </p>
          </div>
          <Link href="/setup">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              添加日历
            </Button>
          </Link>
        </div>

        {calendars.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">还没有日历</h3>
              <p className="text-muted-foreground mb-4">
                点击上方按钮添加您的第一个 Notion 日历同步
              </p>
              <Link href="/setup">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  添加日历
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {calendars.map((calendar) => (
              <Card key={calendar.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Calendar className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">
                          {calendar.databaseName}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          日期字段: {calendar.datePropertyName}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          上次同步: {formatDate(calendar.lastSyncedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          copyToClipboard(
                            getIcsUrl(calendar.icsToken),
                            calendar.id
                          )
                        }
                      >
                        {copiedId === calendar.id ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedCalendar(calendar)}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteCalendar(calendar.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Instructions */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>如何在 Apple Calendar 中添加</CardTitle>
            <CardDescription>
              按照以下步骤将 Notion 日历添加到您的设备
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                  1
                </span>
                <span>点击日历旁边的复制按钮，复制 .ics 链接</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                  2
                </span>
                <span>
                  在 iPhone/Mac 上打开日历应用，选择「文件」→「新建日历订阅」
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                  3
                </span>
                <span>粘贴复制的链接，点击确认</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                  4
                </span>
                <span>
                  建议将自动刷新设置为每小时或每天，以保持同步
                </span>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>

      {/* Detail Dialog */}
      <Dialog
        open={!!selectedCalendar}
        onOpenChange={() => setSelectedCalendar(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedCalendar?.databaseName}</DialogTitle>
            <DialogDescription>日历订阅详情</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                ICS 订阅链接
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={
                    selectedCalendar
                      ? getIcsUrl(selectedCalendar.icsToken)
                      : ""
                  }
                  className="flex-1 p-2 text-sm rounded-md border bg-muted"
                />
                <Button
                  variant="outline"
                  onClick={() =>
                    selectedCalendar &&
                    copyToClipboard(
                      getIcsUrl(selectedCalendar.icsToken),
                      "dialog"
                    )
                  }
                >
                  {copiedId === "dialog" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              <p>将此链接添加到任何支持 iCalendar 的应用：</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Apple Calendar (iPhone/Mac)</li>
                <li>Google Calendar</li>
                <li>Microsoft Outlook</li>
                <li>任何支持 .ics 格式的日历应用</li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
