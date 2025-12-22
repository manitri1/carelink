'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send } from 'lucide-react';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';

interface ContactFormProps {
  onSubmit?: (data: ContactFormData) => Promise<void>;
}

export interface ContactFormData {
  category: string;
  subject: string;
  email: string;
  message: string;
}

const CONTACT_CATEGORIES = [
  { value: 'general', label: '일반 문의' },
  { value: 'technical', label: '기술 지원' },
  { value: 'billing', label: '결제 문의' },
  { value: 'feature', label: '기능 제안' },
  { value: 'bug', label: '버그 신고' },
  { value: 'other', label: '기타' },
];

/**
 * 문의하기 폼 컴포넌트
 */
export function ContactForm({ onSubmit }: ContactFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<ContactFormData>({
    category: '',
    subject: '',
    email: '',
    message: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.category || !formData.subject || !formData.email || !formData.message) {
      toast({
        title: '입력 오류',
        description: '모든 필드를 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSubmit) {
        await onSubmit(formData);
      } else {
        // 기본 제출 로직 (API 호출)
        const response = await fetch('/api/support/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });

        if (!response.ok) {
          throw new Error('문의 전송 실패');
        }
      }

      toast({
        title: '문의 접수 완료',
        description: '문의가 성공적으로 접수되었습니다. 빠른 시일 내에 답변드리겠습니다.',
      });

      // 폼 초기화
      setFormData({
        category: '',
        subject: '',
        email: '',
        message: '',
      });
    } catch (error) {
      toast({
        title: '문의 전송 실패',
        description: error instanceof Error ? error.message : '문의를 전송하는 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>문의하기</CardTitle>
        <CardDescription>
          궁금한 사항이나 문제가 있으시면 문의해주세요.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="category">문의 유형 *</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger id="category">
                <SelectValue placeholder="문의 유형을 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {CONTACT_CATEGORIES.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">이메일 *</Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subject">제목 *</Label>
            <Input
              id="subject"
              placeholder="문의 제목을 입력하세요"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">내용 *</Label>
            <Textarea
              id="message"
              placeholder="문의 내용을 상세히 입력해주세요"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              rows={6}
              required
            />
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? (
              <>
                <Loader2 className={getIconSize('sm') + ' mr-2 animate-spin'} />
                전송 중...
              </>
            ) : (
              <>
                <STANDARD_ICONS.action.share className={getIconSize('sm') + ' mr-2'} />
                문의 전송
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

