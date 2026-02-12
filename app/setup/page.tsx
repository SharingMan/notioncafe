"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Database, ArrowRight, Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface Database {
  id: string;
  title: string;
  dateProperties: { name: string; type: string }[];
  titleProperty: string | null;
}

export default function SetupPage() {
  const [databases, setDatabases] = useState<Database[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDb, setSelectedDb] = useState<Database | null>(null);
  const [selectedDateProp, setSelectedDateProp] = useState("");
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchDatabases();
  }, []);

  async function fetchDatabases() {
    try {
      const res = await fetch("/api/databases");
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        throw new Error(data.error);
      }

      setDatabases(data.databases || []);
    } catch (error) {
      toast.error("获取数据库失败");
    } finally {
      setLoading(false);
    }
  }

  async function createCalendar() {
    if (!selectedDb || !selectedDateProp) return;

    setCreating(true);
    try {
      const res = await fetch("/api/calendars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notionDatabaseId: selectedDb.id,
          databaseName: selectedDb.title,
          datePropertyName: selectedDateProp,
          titlePropertyName: selectedDb.titleProperty,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error);
      }

      toast.success("日历创建成功");
      router.push("/dashboard");
    } catch (error) {
      toast.error("创建日历失败");
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen p-4 md:p-8 bg-gradient-to-b from-background to-muted">
        <div className="max-w-2xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gradient-to-b from-background to-muted">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">选择日历数据库</h1>
            <p className="text-muted-foreground">选择要同步到日历的 Notion 数据库</p>
          </div>
          <Link href="/dashboard">
            <Button variant="outline">跳过</Button>
          </Link>
        </div>

        {databases.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Database className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">没有找到日历数据库</h3>
              <p className="text-muted-foreground mb-4">
                您的 Notion 工作区中没有包含日期属性的数据库。
              </p>
              <Link href="/dashboard">
                <Button>前往管理面板</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {databases.map((db) => (
              <Card
                key={db.id}
                className={`cursor-pointer transition-all ${
                  selectedDb?.id === db.id
                    ? "border-primary ring-2 ring-primary/20"
                    : "hover:border-primary/50"
                }`}
                onClick={() => {
                  setSelectedDb(db);
                  setSelectedDateProp(db.dateProperties[0]?.name || "");
                }}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Calendar className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{db.title}</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {db.dateProperties.length} 个日期字段
                      </p>

                      {selectedDb?.id === db.id && (
                        <div className="mt-4 space-y-3">
                          <div>
                            <label className="text-sm font-medium mb-2 block">
                              选择日期字段
                            </label>
                            <select
                              className="w-full p-2 rounded-md border bg-background"
                              value={selectedDateProp}
                              onChange={(e) => setSelectedDateProp(e.target.value)}
                            >
                              {db.dateProperties.map((prop) => (
                                <option key={prop.name} value={prop.name}>
                                  {prop.name} ({prop.type})
                                </option>
                              ))}
                            </select>
                          </div>

                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              createCalendar();
                            }}
                            disabled={creating}
                            className="w-full"
                          >
                            {creating ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                创建中...
                              </>
                            ) : (
                              <>
                                创建日历同步
                                <ArrowRight className="h-4 w-4 ml-2" />
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                    {selectedDb?.id === db.id && (
                      <Check className="h-5 w-5 text-primary flex-shrink-0" />
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
