import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

const BOARD_MOCK = `(() => {
  window.__posts = [{ id: 7, kind: 'idea', nick: '원조희수', body: '보스 타워 층수 저장되면 좋겠어요', status: 'fixed', reply: '넣었어요!', replied_at: new Date().toISOString(), likes: 3, liked: false, mine: false, at: new Date(Date.now() - 7200e3).toISOString() }];
  window.__postCalls = [];
  __rpc.hb_post_list = a => { __postCalls.push(['list', a]); return __posts.filter(p => (!a.p_kind || p.kind === a.p_kind) && (!a.p_mine || p.mine)); };
  __rpc.hb_post_write = a => { __postCalls.push(['write', a]); __posts.unshift({ id: 8, kind: a.p_kind, nick: '나', body: a.p_body, status: 'new', reply: null, likes: 0, liked: false, mine: true, at: new Date().toISOString() }); return { ok: true, id: 8 }; };
  __rpc.hb_post_like = a => { const p = __posts.find(x => x.id === a.p_id); p.liked = !p.liked; p.likes += p.liked ? 1 : -1; return { ok: true, likes: p.likes, liked: p.liked }; };
  __rpc.hb_post_delete = a => { window.__posts = __posts.filter(x => x.id !== a.p_id); return { ok: true }; };
  __rpc.hb_post_news = () => 1;
})()`;

test('베타 게시판: 목록·글쓰기(정보 첨부)·공감·내 글·지우기, 창 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 12 });
  await page.evaluate(MOCK_SB); await page.evaluate(BOARD_MOCK);
  await page.evaluate(() => showTitle());
  await expect(page.locator('#tnav [data-nav="soc"]')).toHaveClass(/bddot/); // 내 글에 새 답변 → 소셜 탭에 점
  await tap(page, '#tBoard');
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('.bdpost')).toHaveCount(1);
  await expect(page.locator('.bdpost .bdreply')).toContainText('넣었어요');
  await expect(page.locator('.bdpost .bds')).toHaveText('고침');
  const gap = await page.evaluate(() => { const p = document.querySelector('.bdpanel').getBoundingClientRect(), h = document.querySelector('#board .mhead').getBoundingClientRect(), t = document.querySelector('.bdtabs .btn').getBoundingClientRect(), b = document.querySelector('.bdintro').getBoundingClientRect();
    return [t.top - h.bottom, t.left - p.left, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); for (const g of gap.slice(1)) expect(g).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/board.png' });
  // 공감
  await page.click('[data-bd="like"][data-v="7"]');
  await expect(page.locator('[data-bd="like"][data-v="7"]')).toContainText('4');
  // 글쓰기
  await page.click('[data-bd="write"]');
  await page.click('[data-bd="kind"][data-v="bug"]');
  await page.fill('#bdText', '자동사냥 중에 보리가 사라져요');
  await expect(page.locator('#bdCnt')).toHaveText('16 / 500');
  await page.screenshot({ path: 'test-results/shots/board-write.png' });
  await page.click('[data-bd="send"]');
  const w = await page.evaluate(() => __postCalls.find(c => c[0] === 'write')[1]);
  expect(w.p_kind).toBe('bug'); expect(w.p_body).toBe('자동사냥 중에 보리가 사라져요'); expect(w.p_meta.lv).toBe(12); expect(w.p_meta.ed).toBe('main');
  await expect(page.locator('.bdtabs .btn.on')).toHaveText('내 글');
  await expect(page.locator('.bdpost.mine')).toHaveCount(1);
  // 지우기
  await page.click('[data-bd="del"][data-v="8"]'); await page.click('#cfYes');
  await expect(page.locator('.bdpost.mine')).toHaveCount(0);
  await page.click('[data-bd="close"]'); await expect(page.locator('#board')).toBeHidden();
});
