# E2E 시험

Playwright 로 개발 서버(`http://localhost:9000`)의 화면과 빌드 결과물(`out/`)을 확인한다.

## 실행

```bash
npm run build      # static-export 시험과 글 이미지가 이 결과물을 쓴다
npm run test:e2e
```

- 개발 서버는 Playwright 가 띄우고 끈다. 9000 번에 이미 떠 있으면 그 서버를 쓴다.
- 파일 하나만: `npx playwright test blog-post`
- 이름으로 하나만: `npx playwright test -g "theme toggle"`
- 화면을 보면서: `npm run test:e2e:ui`
- 마지막 결과 보기: `npm run test:e2e:report`

## 파일

| 파일                      | 확인하는 것                                                            |
| ------------------------- | ---------------------------------------------------------------------- |
| `blog-navigation.spec.ts` | 장부의 글 목록·연도·두 칸, 헤더 메뉴, 테마, 뒤로가기, 휴대폰 화면      |
| `blog-post.spec.ts`       | 글 본문, 장부 줄, 글 정보, 목차, 코드 색, 이미지 크게 보기, 공유, 날짜 |
| `image-paths.spec.ts`     | 글 폴더의 이미지가 맞는 주소로 나오는지                                |
| `search-and-tags.spec.ts` | 검색, 태그 목록, 태그별 글 목록                                        |
| `url-routing.spec.ts`     | 한글·인코딩된 주소, 카테고리별 주소, 없는 주소                         |
| `accessibility.spec.ts`   | 키보드, 이름표, 명도 대비, 글꼴, 스크립트 오류, 휴대폰 화면            |
| `static-export.spec.ts`   | `out/` 의 글·사이트맵·RSS·robots·canonical·구조화 데이터·끊긴 링크     |

`utils/` 의 도우미:

- `fixtures.ts` — 시험 파일은 `@playwright/test` 대신 여기서 `test` 와 `expect` 를 가져온다.
  바깥 서버로 나가는 요청을 막아 방문 집계에 시험 기록이 남지 않게 한다.
- `navigation.ts` — 페이지를 열고 버튼이 반응할 때까지 기다린다. 열지 못하면 실패한다.
- `posts.ts` — `_posts` 와 `_drafts` 를 직접 읽은 글 목록. 화면에 나와야 할 값은 여기서 구한다.

## 새 시험을 쓸 때

- 요소가 있을 때만 확인하는 `if (await x.isVisible())` 와 실패를 삼키는 `try/catch` 를 쓰지 않는다.
  요소가 사라진 날에도 시험이 통과한다.
- `waitForTimeout` 대신 기다리는 상태를 `expect` 로 적는다.
- 다 쓴 뒤 확인 대상 코드를 일부러 망가뜨려 시험이 실패하는지 본다.
- 모바일 화면은 `test.use({ viewport })` 로 그 묶음만 바꾼다. 브라우저 프로젝트는 데스크톱 크로미움 하나다.
- 복사 버튼은 `navigator.clipboard.writeText` 를 가짜로 바꾸고 누른다. 헤드리스에서도 진짜 클립보드에 쓴다.
