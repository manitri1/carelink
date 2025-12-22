'use client';

import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { HelpCircle, MessageCircle, BookOpen, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { FAQSection } from '@/components/support/faq-section';
import { ContactForm } from '@/components/support/contact-form';
import { FAQ_DATA, FAQ_CATEGORIES } from '@/lib/support/faq-data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function SupportPage() {
  return (
    <MainLayout showSidebar={true}>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">고객센터</h1>
          <p className="text-muted-foreground mt-2">
            도움이 필요하신가요? 문의하거나 가이드를 확인하세요.
          </p>
        </div>

        <Tabs defaultValue="faq" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="faq" className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4" />
              <span className="hidden sm:inline">FAQ</span>
            </TabsTrigger>
            <TabsTrigger value="contact" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              <span className="hidden sm:inline">문의하기</span>
            </TabsTrigger>
            <TabsTrigger value="guide" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">가이드</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="faq">
            <FAQSection 
              faqs={FAQ_DATA} 
              categories={FAQ_CATEGORIES.filter(c => c !== '전체')}
            />
          </TabsContent>

          <TabsContent value="contact">
            <ContactForm />
          </TabsContent>

          <TabsContent value="guide">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  이용 가이드
                </CardTitle>
                <CardDescription>
                  서비스 이용 방법을 단계별로 안내합니다.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  상세한 사용 가이드는 가이드 페이지에서 확인하실 수 있습니다.
                </p>
                <Button asChild>
                  <Link href="/guide">
                    <BookOpen className="h-4 w-4 mr-2" />
                    가이드 보기
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              <CardTitle>이메일 문의</CardTitle>
            </div>
            <CardDescription>
              이메일로 직접 문의하실 수 있습니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              <a 
                href="mailto:support@carelink.com" 
                className="text-primary hover:underline"
              >
                support@carelink.com
              </a>
            </p>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

