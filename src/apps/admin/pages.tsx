import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { ApiError } from '@/core/client';
import { useAction } from '@/core/hooks';
import { htmlBlocks, htmlToText, textToHtml } from '@/core/html';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Chips, Field, Loaded, Notice, Section, T } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

const PAGES = [{ value: 'terms', label: 'Terms of service' }, { value: 'privacy', label: 'Privacy policy' }, { value: 'cancellation', label: 'Cancellation' }];

function Editor({ slug, name, page }: { slug: string; name: string; page: { title: string; htmlContent: string } | null }) {
  const [title, setTitle] = useState(page?.title ?? name);
  const [text, setText] = useState(htmlToText(page?.htmlContent ?? ''));
  const [ask, setAsk] = useState(false);
  const save = useAction(() => api.admin.savePage(slug, title.trim(), textToHtml(text)), { inline: true, refresh: ['page'], done: 'Page published', onDone: () => setAsk(false) });
  const rich = /<(a|img|table|strong|em|b|i)[\s>]/i.test(page?.htmlContent ?? '');
  return (
    <>
      {page ? null : <Notice tone="warn" icon="file-alert-outline">This page is not published yet. Guests see a note that it is missing.</Notice>}
      {rich ? <Notice tone="warn" icon="alert-outline">The present page has links, bold text or tables. Saving here keeps the words but not that formatting.</Notice> : null}
      <Field label="Title" value={title} onChange={setTitle} maxLength={120} />
      <Field label="Text" value={text} onChange={setText} multiline maxLength={150_000} hint={'Leave an empty line between paragraphs. Start a heading with "# " and a list line with "• ".'} />
      {text.trim() ? <Section title="How it looks"><Card style={{ gap: space.m }}><T v="title">{title}</T>{htmlBlocks(textToHtml(text)).slice(0, 60).map((b, i) => <T key={i} v={b.heading ? 'heading' : 'body'}>{b.text}</T>)}</Card></Section> : null}
      <Button title="Publish" busy={save.busy} disabled={title.trim().length < 2 || !text.trim()} onPress={() => { save.reset(); setAsk(true); }} />
      <T v="small" c={color.slate} center>The page changes on the website and in the guest app straight away.</T>
      <ConfirmSheet open={ask} title={`Publish ${name.toLowerCase()}?`} text="Everyone sees the new text straight away. The old text is replaced." confirm="Publish" busy={save.busy} error={save.error} onClose={() => setAsk(false)} onConfirm={() => save.run()} />
    </>
  );
}

export default function Pages() {
  const [slug, setSlug] = useState('terms');
  const page = useQuery({ queryKey: ['page', slug], queryFn: () => api.common.page(slug).catch((e: unknown) => { if (e instanceof ApiError && e.status === 404) return null; throw e; }) });
  return (
    <Screen title="Website pages" need={['SETTINGS_MANAGE']}>
      <Chips options={PAGES} value={slug} onChange={setSlug} />
      <Loaded query={page} rows={1}>{(p) => <Editor key={slug} slug={slug} name={PAGES.find((x) => x.value === slug)?.label ?? slug} page={p} />}</Loaded>
    </Screen>
  );
}
