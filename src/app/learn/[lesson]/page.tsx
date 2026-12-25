import type { Metadata } from 'next';
import { LESSONS } from '@/lib/lessons';
import { listOf } from '@/lib/utils';
import { Lesson } from '@/views/lesson';

interface LessonPageProps {
  params: Promise<{ lesson: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () =>
  LESSONS.map((_, i) => ({ lesson: String(i + 1) }));

export const generateMetadata = async ({
  params,
}: LessonPageProps): Promise<Metadata> => {
  const { lesson } = await params;
  const { chars } = LESSONS[Number(lesson) - 1];
  return { title: `Lesson ${lesson}: ${listOf(chars)}` };
};

const LessonPage = async ({ params }: LessonPageProps) => (
  <Lesson index={Number((await params).lesson) - 1} />
);

export default LessonPage;
