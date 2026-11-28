소개 사이트
============

이름으로 소개를 검색하고, 소개와 좋아요, 댓글을 함께 볼 수 있는 사이트입니다.

GitHub Pages에 올리기
--------------------
1. ZIP 파일을 풀어 주세요.
2. 저장소 첫 화면에서 Add file > Upload files를 선택해 주세요.
3. index.html, config.js, assets 폴더를 저장소의 첫 화면에 올려 주세요. ZIP 파일 자체를 올리면 사이트가 열리지 않습니다.
4. Commit changes를 눌러 저장해 주세요.
5. Settings > Pages에서 Branch를 main, 폴더를 /(root)로 선택하고 저장해 주세요.

온라인 저장 연결하기
------------------
1. Supabase에서 프로젝트를 만들어 주세요.
2. SQL Editor에서 이 폴더의 supabase-schema.sql 내용을 실행해 주세요. 소개, 좋아요, 댓글 테이블과 공개 사진 저장소가 만들어집니다.
3. Supabase 프로젝트 설정에서 Project URL과 anon/public 키를 확인해 주세요.
4. config.js의 supabaseUrl과 supabaseAnonKey에 각각 입력해 주세요. service_role 키는 절대 넣지 마세요.
5. 수정한 config.js를 GitHub 저장소에 다시 올려 주세요. 사이트를 새로고침하면 온라인 표시가 나오고, 새 소개와 사진, 좋아요, 댓글이 온라인에 저장됩니다.

소개는 방문자 누구나 볼 수 있습니다. 닉네임을 사용하고, 얼굴·학교·전화번호·집 위치 등 개인정보가 담긴 내용은 올리지 마세요. 공개 댓글에는 욕설 필터가 있지만, 공개 사이트이므로 댓글을 확인할 관리 방법도 준비해 주세요.

계정 링크
---------
- 계정 이름 입력 칸은 없습니다. GitHub 링크를 넣으면 프로필 이름을 자동으로 찾아 표시합니다.
- Discord는 로그인 버튼을 눌러 계정을 확인할 수 있습니다. Discord Developer Portal의 OAuth2 Redirects에 사이트 주소를 등록한 뒤, config.js의 discordClientId와 discordRedirectUri도 입력해 주세요.
- Discord 로그인은 identify 권한과 PKCE를 사용합니다. 클라이언트 시크릿은 사이트 코드에 넣지 마세요.
- 이름 자동 확인은 GitHub와 Discord만 지원합니다. 다른 사이트 링크는 링크 자체만 표시됩니다.

사진과 꾸미기
------------
- 사진은 선택 사항입니다. 선택하지 않으면 기본 사람 그림이 표시됩니다.
- PNG, JPG, WebP 사진을 2MB까지 등록할 수 있습니다.
- 그라데이션은 이름에만 적용됩니다. 색상 선택에서 세 가지 색을 고를 수 있고, 소개 내용은 단색으로 표시됩니다.
- 개발자 소개와 숨은 강아지는 assets/base-profile.png를 사용합니다.
- 호환기기 버튼에서 픽셀 기기 그림을 확인할 수 있습니다.
