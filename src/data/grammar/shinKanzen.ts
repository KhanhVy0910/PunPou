import type { GrammarPoint } from '../../types/grammar';

export const SHIN_KANZEN_GRAMMAR: GrammarPoint[] = [
  // ================= Bài 1-2 =================
  {
    id: 'skm-g01',
    lessonId: 'skm-01',
    pattern: '～うちに / ～ないうちに',
    meaning: 'Trong lúc… / Trước khi trạng thái thay đổi (その間に・その状態が変わる前に何かをする)',
    connections: [
      'Vる / Vない / Vている + うちに',
      'Aい + うちに',
      'Aな + なうちに',
      'N + のうちに',
    ],
    usage:
      'Diễn tả việc thực hiện một hành động nào đó nhân lúc một trạng thái hoặc điều kiện hiện tại vẫn đang duy trì, trước khi nó thay đổi (hoặc với ～ないうちに là tranh thủ làm trước khi sự việc không mong muốn xảy ra).',
    examples: [
      {
        jp: '日本にいるうちに、一度京都を訪ねたいと思っている。',
        furigana: 'にほんにいるうちに、いちどきょうとをたずねたいとおもっている。',
        vi: 'Trong lúc còn ở Nhật, tôi định sẽ đi thăm Kyoto một lần.',
      },
      {
        jp: '子供が寝ているうちに、掃除をしてしまいましょう。',
        furigana: 'こどもがねているうちに、そうじをしてしまいましょう。',
        vi: 'Trong khi con đang ngủ, làm xong việc dọn dẹp nào.',
      },
      {
        jp: '冷めないうちに、どうぞ召し上がってください。',
        furigana: 'さめないうちに、どうぞめしあがってください。',
        vi: 'Mời bác ăn ngay khi nó chưa nguội ạ.',
      },
    ],
    notes: [
      'Chú ý chia đúng trước うちに: tính từ đuôi な giữ な (きれいなうちに), danh từ thêm の (今日のうちに).',
      'Khác với あいだに (nhấn mạnh khoảng thời gian cố định): うちに nhấn mạnh tranh thủ trước khi trạng thái kết thúc hoặc biến đổi.',
    ],
  },
  {
    id: 'skm-g02',
    lessonId: 'skm-01',
    pattern: '～てからでないと / ～てからでなければ',
    meaning: 'Nếu không làm V1 trước thì không thể làm V2 / Sau khi… mới có thể…',
    connections: ['Vて + からでないと / からでなければ + (phủ định / bất khả năng)'],
    usage:
      'Nhấn mạnh rằng nếu hành động đứng trước chưa hoàn thành thì điều đứng sau cũng không thể thực hiện được. Vế sau luôn mang nghĩa phủ định hoặc không thể.',
    examples: [
      {
        jp: 'お金をいただいてからでないと、商品はお届けできません。',
        furigana: 'おかねをいただいてからでないと、しょうひんはおとどけできません。',
        vi: 'Nếu chưa nhận được tiền thì hàng cũng không giao được.',
      },
      {
        jp: 'この仕事は訓練を受けてからでないと無理でしょう。',
        furigana: 'このしごとはくんれんをうけてからでないとむりでしょう。',
        vi: 'Công việc này mà không được huấn luyện thì không làm được đâu.',
      },
      {
        jp: '契約書の内容を確認してからでなければ、判は押せません。',
        furigana: 'けいやくしょのないようをかくにんしてからでなければ、はんはおせません。',
        vi: 'Chưa xác nhận lại nội dung hợp đồng thì không đóng dấu được.',
      },
    ],
    notes: [
      'Vế sau thường là động từ phủ định (～ない, ～ません, ～できない) hoặc từ mang nghĩa phủ định như 無理だ, だめだ.',
    ],
  },
  {
    id: 'skm-g03',
    lessonId: 'skm-01',
    pattern: '～ところに / ～ところへ / ～ところを',
    meaning: 'Đúng lúc…, đúng vào hoàn cảnh đang… thì…',
    connections: [
      'Vる / Vている / Vた + ところに / ところへ / ところを',
      'Aい / Aな / Nの + ところに / ところへ',
    ],
    usage:
      'Diễn tả thời điểm một sự việc khác xảy ra chen vào đúng lúc hành động ở vế trước sắp diễn ra (Vる), đang diễn ra (Vている) hoặc vừa mới kết thúc (Vた).',
    examples: [
      {
        jp: 'ちょうど金さんのうわさをしているところに、本人がやって来た。',
        furigana: 'ちょうどきんさんのうわさをしているところに、ほんにんがやってきた。',
        vi: 'Vừa lúc đang tán gẫu về anh Kim, thì chính anh ấy đã đến.',
      },
      {
        jp: 'これから寝ようとしたところへ、友達が訪ねてきた。',
        furigana: 'これからねようとしたところへ、ともだちがたずねてきた。',
        vi: 'Đang định đi ngủ thì bạn lại đến chơi.',
      },
      {
        jp: 'こっそりタバコを吸っているところを、妹に見られた。',
        furigana: 'こっそりたばこをすっているところを、いもうとにみられた。',
        vi: 'Đang lúc hút thuốc lá trộm lại bị cô em bắt gặp.',
      },
    ],
    notes: [
      'Phân biệt trợ từ đi kèm: ところに/へ thường đi với động từ di chuyển/xuất hiện (来た, 電話がかかってきた); ところを thường đi với động từ như 見られた, 注意された, 助けられた (bị nhìn thấy/bắt gặp/giúp đỡ đúng lúc đang làm gì).',
    ],
  },
  {
    id: 'skm-g04',
    lessonId: 'skm-01',
    pattern: '～とおり(に) / ～どおり(に)',
    meaning: 'Đúng như…, làm giống như…',
    connections: [
      'Vる / Vた + とおり(に)',
      'N + のとおり(に)',
      'N + どおり(に)',
    ],
    usage:
      'Diễn tả hành động hoặc kết quả diễn ra y hệt theo chỉ dẫn, lời nói, suy nghĩ hoặc dự đoán trước đó.',
    examples: [
      {
        jp: '説明書に書いてあるとおりにやってみてください。',
        furigana: 'せつめいしょにかいてあるとおりにやってみてください。',
        vi: 'Hãy thử làm theo như được viết trong bản hướng dẫn.',
      },
      {
        jp: 'あの人の言ったとおりにすれば、大丈夫です。',
        furigana: 'あのひとのいったとおりにすれば、だいじょうぶです。',
        vi: 'Nếu làm như ông kia nói thì không sao cả.',
      },
      {
        jp: '予想どおり、Aチームが優勝した。',
        furigana: 'よそうどおり、Aチームがゆうしょうした。',
        vi: 'Đúng như dự đoán, đội A đã vô địch.',
      },
    ],
    notes: [
      'Khi nối trực tiếp với danh từ không qua の thì biến âm thành どおり (ví dụ: 計画どおり, 予想どおり). Nếu có の thì giữ nguyên のとおり (矢印のとおり).',
    ],
  },
  {
    id: 'skm-g05',
    lessonId: 'skm-01',
    pattern: '～によって / ～により / ～による / ～によっては',
    meaning: 'Tùy theo…, ứng với… (mà có sự khác nhau)',
    connections: ['N + によって / により / によるN / によっては'],
    usage:
      'Biểu thị rằng tùy thuộc vào đối tượng, hoàn cảnh hoặc điều kiện khác nhau mà kết quả hoặc trạng thái ở vế sau sẽ khác nhau.',
    examples: [
      {
        jp: '習慣は国によって違う。',
        furigana: 'しゅうかんはくにによってちがう。',
        vi: 'Tập quán thì khác nhau tùy theo từng nước.',
      },
      {
        jp: '努力したかどうかにより、成果も違うと思う。',
        furigana: 'どりょくしたかどうかにより、せいかもちがうとおもう。',
        vi: 'Tôi nghĩ là tùy theo có nỗ lực hay không, kết quả cũng khác nhau.',
      },
      {
        jp: '服装の時代による変化について研究したい。',
        furigana: 'ふくそうのじだいによるへんかについてけんきゅうしたい。',
        vi: 'Tôi muốn nghiên cứu về sự thay đổi y phục theo thời đại.',
      },
    ],
    notes: [
      'Dạng によっては nhấn mạnh một trường hợp cụ thể nào đó ("tùy trường hợp mà có khi...").',
      'Khi bổ nghĩa cho danh từ phía sau phải dùng による + N.',
    ],
  },
  {
    id: 'skm-g06',
    lessonId: 'skm-01',
    pattern: '～たび(に)',
    meaning: 'Mỗi khi…, cứ mỗi lần…',
    connections: ['Vる + たび(に)', 'N + のたび(に)'],
    usage:
      'Diễn tả sự việc lặp đi lặp lại: cứ hễ hành động hay sự kiện ở vế trước xảy ra thì vế sau lại xảy ra theo.',
    examples: [
      {
        jp: 'その歌を聞くたびに、幼い日のことを思い出す。',
        furigana: 'そのうたをきくたびに、おさないひのことをおもいだす。',
        vi: 'Mỗi lần nghe bài hát đó, tôi lại nhớ về những ngày thơ ấu.',
      },
      {
        jp: '私は旅行のたびに、絵葉書を買います。',
        furigana: 'わたしはりょこうのたびに、えはがきをかいます。',
        vi: 'Mỗi lần đi du lịch tôi đều mua bưu ảnh.',
      },
      {
        jp: 'その川は大雨のたびに、水があふれて被害が起きている。',
        furigana: 'そのかわはおおあめのたびに、みずがあふれてひがいがおきている。',
        vi: 'Con sông đó mỗi lần mưa lớn, nước dâng lên gây ra thiệt hại.',
      },
    ],
    notes: [
      'Không dùng cho hành động lặp lại mang tính thói quen hằng ngày thông thường (như mỗi sáng đánh răng); thường dùng cho sự kiện, dịp đặc biệt hoặc cảm xúc tự nhiên dâng lên.',
    ],
  },
  {
    id: 'skm-g07',
    lessonId: 'skm-01',
    pattern: '～ば～ほど',
    meaning: 'Càng… càng…',
    connections: [
      'Vば + Vる + ほど',
      'Aいければ + Aい + ほど',
      'Aななら / であれば + Aな / である + ほど',
      'Nなら / であれば + Nである + ほど',
    ],
    usage:
      'Diễn tả tỷ lệ thuận: khi mức độ của mặt thứ nhất tăng lên thì mức độ của mặt thứ hai cũng tăng lên tương ứng.',
    examples: [
      {
        jp: '練習すればするほど上手になります。',
        furigana: 'れんしゅうすればするほどじょうずになります。',
        vi: 'Càng luyện tập thì càng giỏi.',
      },
      {
        jp: '給料は高ければ高いほどいいですね。',
        furigana: 'きゅうりょうはたかければたかいほどいいですね。',
        vi: 'Lương càng cao càng tốt nhỉ.',
      },
      {
        jp: '家庭の電気製品は操作が簡単なら簡単なほどいい。',
        furigana: 'かていのでんきせいひんはそうさがかんたんならかんたんなほどいい。',
        vi: 'Đồ điện trong gia đình thì sử dụng càng đơn giản càng tốt.',
      },
    ],
    notes: [
      'Thường lặp lại cùng một động từ hoặc tính từ ở cả hai vế (đầu tiên chia thể điều kiện ば, sau giữ nguyên thể từ điển/tính từ).',
    ],
  },
  {
    id: 'skm-g08',
    lessonId: 'skm-01',
    pattern: '～ほど',
    meaning: 'Càng… càng… (rút gọn của ～ば～ほど)',
    connections: ['Vる / Aい / Aな / N + ほど'],
    usage:
      'Thể hiện khi mức độ của một phía thay đổi thì mức độ của phía kia cũng thay đổi theo, lược bỏ vế điều kiện ～ば.',
    examples: [
      {
        jp: '値段が高いほど品物がいいとは限らない。',
        furigana: 'ねだんがたかいほどしなものがいいとはかぎらない。',
        vi: 'Không hẳn cứ giá càng cao thì hàng càng tốt đâu.',
      },
      {
        jp: '推理小説は複雑なほど面白い。',
        furigana: 'すいりしょうせつはふくざつなほどおもしろい。',
        vi: 'Tiểu thuyết trinh thám thì càng phức tạp càng hấp dẫn.',
      },
      {
        jp: '頭がいい人ほど自慢しない。',
        furigana: 'あたまがいいひとほどじまんしない。',
        vi: 'Người càng thông minh càng không tự mãn.',
      },
    ],
    notes: [
      'Chú ý nối tính từ đuôi な giữ nguyên な + ほど (複雑なほど). Danh từ nối trực tiếp + ほど.',
    ],
  },
  {
    id: 'skm-g09',
    lessonId: 'skm-01',
    pattern: '～ついでに',
    meaning: 'Nhân tiện, tiện thể…',
    connections: ['Vる / Vた + ついでに', 'N + のついでに'],
    usage:
      'Lúc làm một việc chính nào đó, lợi dụng cơ hội đó để làm thêm một việc phụ khác.',
    examples: [
      {
        jp: '銀行へ行くついでにこの手紙を出してくれませんか。',
        furigana: 'ぎんこうへいくついでにこのてがみをだしてくれませんか。',
        vi: 'Tiện thể đến ngân hàng anh gửi cho em lá thư này được không ạ?',
      },
      {
        jp: 'デパートへ買い物に行ったついでに、着物の展示会を見て来た。',
        furigana: 'デパートへかいものにいったついでに、きもののてんじかいをみてきた。',
        vi: 'Tiện thể đi trung tâm mua sắm, tôi đã ghé xem triển lãm kimono.',
      },
      {
        jp: '買い物のついでに本屋に寄った。',
        furigana: 'かいもののついでにほんやによった。',
        vi: 'Tiện thể đi mua sắm, tôi đã ghé vào hiệu sách.',
      },
    ],
    notes: [
      'Việc đứng trước ついでに là việc chính có chủ đích, việc đứng sau là việc phụ làm kèm theo nhân cơ hội đó.',
    ],
  },

  // ================= Bài 3-4 =================
  {
    id: 'skm-g10',
    lessonId: 'skm-02',
    pattern: '～くらい / ～ぐらい / ～くらいだ / ～ぐらいだ',
    meaning: 'Đến mức…, cỡ như… (biểu thị mức độ trạng thái)',
    connections: ['Vる / Vない / Aい / Aな + な / N + くらい(だ)'],
    usage:
      'Đưa ra một ví dụ cụ thể hoặc cảm nhận để mô tả mức độ cao/nhiều/nặng của một trạng thái nào đó.',
    examples: [
      {
        jp: '棚から物が落ちるくらい大きい地震があった。',
        furigana: 'たなからものがおちるくらいおおきいじしんがあった。',
        vi: 'Đã có trận động đất lớn đến mức đồ vật rơi từ trên giá xuống.',
      },
      {
        jp: 'この辺りは夜になると、寂しいくらい静かだ。',
        furigana: 'このあたりはよるになると、さびしいくらいしずかだ。',
        vi: 'Khi đêm xuống, vùng quanh đây yên tĩnh đến mức cô quạnh.',
      },
      {
        jp: 'おなかが痛くて、がまんできないぐらいだった。',
        furigana: 'おなかがいたくて、がまんできないぐらいだった。',
        vi: 'Bụng đau đến mức không chịu nổi.',
      },
    ],
    notes: [
      'Có thể dùng ほど thay thế với sắc thái hơi trang trọng hơn một chút.',
    ],
  },
  {
    id: 'skm-g11',
    lessonId: 'skm-02',
    pattern: '～くらい…はない / ～ほど…はない',
    meaning: 'Không có ai/cái gì bằng…, … là nhất',
    connections: ['Vる / N + くらい / ほど + N(人・物・事) + はない / いない'],
    usage:
      'Dùng so sánh để khẳng định đối tượng được nhắc đến đạt mức độ cao nhất ("chưa từng có ai/gì hơn thế").',
    examples: [
      {
        jp: '仲のいい友達と旅行するほど楽しいことはない。',
        furigana: 'なかのいいともだちとりょこうするほどたのしいことはない。',
        vi: 'Không có gì vui bằng đi du lịch cùng bạn thân.',
      },
      {
        jp: '戦争ほど悲惨なものはない。',
        furigana: 'せんそうほどひさんなものはない。',
        vi: 'Không có gì bi thảm bằng chiến tranh.',
      },
      {
        jp: '彼女くらい親切な人はいない。',
        furigana: 'かのじょくらいしんせつなひとはいない。',
        vi: 'Không có ai thân thiện như cô ấy cả.',
      },
    ],
    notes: [
      'Nếu đối tượng so sánh là người thì vế cuối dùng いない (hoặc 会ったことがない), vật/việc dùng ない.',
    ],
  },
  {
    id: 'skm-g12',
    lessonId: 'skm-02',
    pattern: '～くらいなら / ～ぐらいなら',
    meaning: 'Nếu phải… thì thà… còn hơn',
    connections: ['Vる / Vない + くらいなら / ぐらいなら'],
    usage:
      'So sánh giữa một tình huống rất không mong muốn ở vế trước với một lựa chọn khác ở vế sau ("nếu rơi vào cảnh... thì thà... tốt hơn").',
    examples: [
      {
        jp: 'あんな人に頭を下げるくらいなら、お金を借りないほうがいい。',
        furigana: 'あんなひとにあたまをさげるくらいなら、おかねをかりないほうがいい。',
        vi: 'Nếu phải cúi đầu trước người như thế thì thà không vay tiền còn hơn.',
      },
      {
        jp: 'こんなに待たされるくらいなら、歩いて帰ったほうがましだ。',
        furigana: 'こんなにまたされるくらいなら、あるいてかえったほうがましだ。',
        vi: 'Nếu bị bắt đợi lâu thế này thì thà đi bộ về còn hơn.',
      },
    ],
    notes: [
      'Vế sau thường đi với ～たほうがましだ, ～ほうがまだいい, ～たい hoặc câu biểu thị ý chí dứt khoát không làm vế trước.',
    ],
  },
  {
    id: 'skm-g13',
    lessonId: 'skm-02',
    pattern: '～に限る',
    meaning: '… là nhất / Nên làm… là tốt nhất',
    connections: ['Vる / Vない + に限る', 'N + に限る'],
    usage:
      'Đưa ra nhận định chủ quan của người nói rằng phương án hoặc thứ đó là lựa chọn tốt nhất trong hoàn cảnh nhất định.',
    examples: [
      {
        jp: '風邪を引いた時は、部屋を暖かくして寝るに限る。',
        furigana: 'かぜをひいたときは、へやをあたたかくしてねるにかぎる。',
        vi: 'Khi bị cảm, nên giữ ấm phòng và ngủ là tốt nhất.',
      },
      {
        jp: '危険な所には近寄らないに限る。',
        furigana: 'きけんなところにはちかよらないにかぎる。',
        vi: 'Tốt nhất không nên lại gần nơi nguy hiểm.',
      },
      {
        jp: '夏はビールに限る。',
        furigana: 'なつはビールにかぎる。',
        vi: 'Mùa hè thì bia là số 1.',
      },
    ],
    notes: [
      'Động từ chỉ dùng thể từ điển (Vる) hoặc Vない + に限る, không dùng thể quá khứ Vた.',
    ],
  },
  {
    id: 'skm-g14',
    lessonId: 'skm-02',
    pattern: '～に対して(は) / ～に対し / ～に対しても / ～に対する',
    meaning: 'Đối với…, hướng về… (đối tượng, đối phương); trái lại với…',
    connections: ['N + に対して(は) / に対し / に対しても / に対するN'],
    usage:
      'Chỉ đối tượng mà hành động, thái độ hoặc cảm xúc hướng tới; ngoài ra cũng dùng để đối chiếu hai vế tương phản.',
    examples: [
      {
        jp: 'お客様に対して失礼なことを言ってはいけません。',
        furigana: 'おきゃくさまにたいしてしつれいなことをいってはいけません。',
        vi: 'Đối với khách hàng, không được nói điều thất lễ.',
      },
      {
        jp: '被害者に対する補償問題を検討する。',
        furigana: 'ひがいしゃにたいするほしょうもんだいをけんとうする。',
        vi: 'Chúng tôi xem xét vấn đề bồi thường đối với người bị hại.',
      },
      {
        jp: '陳さんは日本の経済だけではなく日本の文化に対しても、興味を持っている。',
        furigana: 'ちんさんはにほんのけいざいだけではなくにほんのぶんかにたいしても、きょうみをもっている。',
        vi: 'Anh Trần không chỉ quan tâm đến kinh tế mà còn cả văn hóa Nhật Bản.',
      },
    ],
    notes: [
      'Khi bổ nghĩa cho danh từ dùng に対する + N. Cần phân biệt với にとって (đứng từ lập trường đánh giá, không phải đối tượng tác động).',
    ],
  },
  {
    id: 'skm-g15',
    lessonId: 'skm-02',
    pattern: '～反面 / ～半面',
    meaning: 'Mặt khác, mặt trái lại…',
    connections: [
      'V / Aい (thể thông thường) + 反面',
      'Aな + な / である + 反面',
      'N + である + 反面',
    ],
    usage:
      'Trình bày hai mặt trái ngược cùng tồn tại trong một sự vật, một con người hoặc một vấn đề (mặt tích cực và mặt tiêu cực).',
    examples: [
      {
        jp: 'この薬はよくきく反面、副作用がある。',
        furigana: 'このくすりはよくきくはんめん、ふくさようがある。',
        vi: 'Thuốc này có tác dụng tốt nhưng mặt trái cũng gây tác dụng phụ.',
      },
      {
        jp: '母は優しい反面、厳しいところもある。',
        furigana: 'ははやさしいはんめん、きびしいところもある。',
        vi: 'Mẹ thì một mặt dịu dàng nhưng cũng có chỗ nghiêm khắc.',
      },
      {
        jp: '彼は紳士である半面、子供っぽいところがある。',
        furigana: 'かれはしんしであるはんめん、こどもっぽいところがある。',
        vi: 'Anh ta một mặt là người lịch thiệp nhưng lại có tính trẻ con.',
      },
    ],
    notes: [
      'Khác với ～一方: ～反面 thường dùng khi hai vế nói về hai mặt đối lập của CÙNG một chủ thể.',
    ],
  },
  {
    id: 'skm-g16',
    lessonId: 'skm-02',
    pattern: '～一方 / ～一方で(は)',
    meaning: 'Mặt khác, trái lại… (so sánh, đối chiếu hoặc song song hai mặt)',
    connections: [
      'V / Aい (thể thông thường) + 一方(で)',
      'Aな + な / である + 一方(で)',
      'N + である + 一方(で)',
    ],
    usage:
      'Dùng để đối chiếu hai sự việc/đối tượng trái ngược nhau (như ～のに対して), hoặc nêu hai mặt hoạt động song song của một chủ thể.',
    examples: [
      {
        jp: '私の仕事は夏は非常に忙しい一方、冬は暇になる。',
        furigana: 'わたしのしごとはなつはひじょうにいそがしいいっぽう、ふゆはひまになる。',
        vi: 'Công việc của tôi mùa hè rất bận, trái lại mùa đông lại nhàn rỗi.',
      },
      {
        jp: '日本は工業製品の輸出国である一方、原材料や農産物の輸入国でもある。',
        furigana: 'にほんはこうぎょうせいひんのゆしゅつこくであるいっぽう、げんざいりょうやのうさんぶつのゆにゅうこくでもある。',
        vi: 'Nhật Bản là nước xuất khẩu sản phẩm công nghiệp, mặt khác cũng là nước nhập khẩu nguyên liệu và nông sản.',
      },
    ],
    notes: [
      'Với danh từ bắt buộc dùng である + 一方(で), không dùng の一方.',
    ],
  },
  {
    id: 'skm-g17',
    lessonId: 'skm-02',
    pattern: '～というより',
    meaning: 'Nói là… thì đúng hơn là…',
    connections: ['V / Aい / Aな(bỏ だ) / N(bỏ だ) + というより'],
    usage:
      'Nhận xét rằng thay vì dùng từ ngữ/cách đánh giá ở vế trước, dùng cách diễn đạt ở vế sau sẽ chính xác và thích đáng hơn.',
    examples: [
      {
        jp: '彼の言い方は勧めているというより、強制しているようだ。',
        furigana: 'かれのいいかたはすすめているというより、きょうせいしているようだ。',
        vi: 'Cách nói của anh ta nói là ép buộc thì đúng hơn là khuyên nhủ.',
      },
      {
        jp: '冷房がききすぎて、涼しいというより寒い。',
        furigana: 'れいぼうがききすぎて、すずしいというよりさむい。',
        vi: 'Điều hòa bật mạnh quá, lạnh chứ không phải mát nữa.',
      },
      {
        jp: 'あの人は学者というよりタレントだ。',
        furigana: 'あのひとはがくしゃというよりタレントだ。',
        vi: 'Ông ấy nói là ngôi sao truyền hình thì đúng hơn là học giả.',
      },
    ],
    notes: [
      'Tính từ đuôi な và danh từ thường không kèm だ trước というより (きれいというより, 学者というより).',
    ],
  },
  {
    id: 'skm-g18',
    lessonId: 'skm-02',
    pattern: '～かわりに',
    meaning: 'Thay vì…, thay cho…, bù lại…',
    connections: [
      'A. Không làm V1 mà làm V2: Vる + かわりに',
      'B. Thay thế cho ai/cái gì: N + のかわりに',
      'C. Bù lại tương xứng: V / Aい / Aなな / Nの + かわりに',
    ],
    usage:
      'Có 3 sắc thái chính: (A) làm việc khác thay cho việc A; (B) làm đại diện/vật thay thế cho N; (C) đánh đổi/bù trừ giữa hai mặt.',
    examples: [
      {
        jp: '音楽会に行くかわりに、CDを3枚買うほうがいいと思う。',
        furigana: 'おんがくかいにいくかわりに、CDを3まいかうほうがいいとおもう。',
        vi: 'Thay vì đi nghe hòa nhạc, tôi nghĩ mua 3 đĩa CD có khi tốt hơn.',
      },
      {
        jp: '病気の父のかわりに、私が参りました。',
        furigana: 'びょうきのちちのかわりに、わたしがまいりました。',
        vi: 'Thay cho bố đang bị ốm, tôi đã đến.',
      },
      {
        jp: 'この部屋は狭いかわりに、家賃が安い。',
        furigana: 'このへやはせまいかわりに、やちんがやすい。',
        vi: 'Căn phòng này nhỏ hẹp, bù lại tiền thuê nhà rẻ.',
      },
    ],
    notes: [
      'Phân biệt với にかわって (thường chỉ thay thế vai trò/chủ thể trang trọng, không dùng để bù trừ hai tính chất).',
    ],
  },

  // ================= Bài 5-6 =================
  {
    id: 'skm-g19',
    lessonId: 'skm-03',
    pattern: '～ため(に)',
    meaning: 'Vì…, do… (nguyên nhân khách quan)',
    connections: [
      'V / Aい (thể thông thường) + ため(に)',
      'Aな + な + ため(に)',
      'N + の + ため(に)',
    ],
    usage:
      'Nêu nguyên nhân, lý do dẫn đến một kết quả (thường dùng trong văn phong trang trọng hơn から/ので, có thể đi với kết quả xấu hoặc khách quan).',
    examples: [
      {
        jp: '父はたばこを吸いすぎたために、病気になりました。',
        furigana: 'ちちはたばこをすいすぎたために、びょうきになりました。',
        vi: 'Vì bố hút thuốc quá nhiều nên đã bị bệnh.',
      },
      {
        jp: 'この工場の中は危険なために、入ることができません。',
        furigana: 'このこうじょうのなかはきけんなために、はいることができません。',
        vi: 'Vì bên trong nhà máy nguy hiểm nên không thể vào được.',
      },
      {
        jp: '長く続いた戦争のため、大勢の人が亡くなりました。',
        furigana: 'ながくつづいたせんそうのため、おおぜいのひとがなくなりました。',
        vi: 'Bởi vì cuộc chiến kéo dài nên nhiều người đã thiệt mạng.',
      },
    ],
    notes: [
      'Khi mang nghĩa nguyên nhân, vế trước ため(に) không đi với câu yêu cầu, mệnh lệnh, rủ rê ở vế sau.',
    ],
  },
  {
    id: 'skm-g20',
    lessonId: 'skm-03',
    pattern: '～によって / ～により / ～による (chủ thể)',
    meaning: 'Bởi…, do… (chỉ chủ thể hành động trong câu bị động)',
    connections: ['N + によって / により / によるN'],
    usage:
      'Biểu thị chủ thể thực hiện hành động (thường dùng trong câu bị động về phát minh, sáng tác, quyết định, báo cáo trang trọng thay cho に).',
    examples: [
      {
        jp: 'アメリカ大陸はコロンブスによって発見された。',
        furigana: 'アメリカたいりくはコロンブスによってはっけんされた。',
        vi: 'Châu Mỹ do Columbus phát hiện ra.',
      },
      {
        jp: 'この法案は国会により承認された。',
        furigana: 'このほうあんはこっかいによりしょうにんされた。',
        vi: 'Dự luật này đã được Quốc hội thông qua.',
      },
      {
        jp: '医師による診断の結果を報告します。',
        furigana: 'いしによるしんだんのけっかをほうこくします。',
        vi: 'Tôi xin báo cáo kết quả chẩn đoán bởi bác sĩ.',
      },
    ],
    notes: [
      'Rất hay dùng với các động từ bị động như 発見される, 発明される, 書かれる, 承認される.',
    ],
  },
  {
    id: 'skm-g21',
    lessonId: 'skm-03',
    pattern: '～ことから',
    meaning: 'Từ việc…, do… mà suy ra / mà được gọi là…',
    connections: [
      'V / Aい (thể thông thường) + ことから',
      'Aな + な / である + ことから',
      'N + である + ことから',
    ],
    usage:
      'Đưa ra một sự thật, dấu hiệu hoặc căn cứ làm cơ sở để suy luận, đặt tên hoặc dẫn đến một kết quả ở vế sau.',
    examples: [
      {
        jp: '道がぬれていることから、昨夜、雨が降ったことがわかった。',
        furigana: 'みちがぬれていることから、ゆうべ、あめがふったことがわかった。',
        vi: 'Từ việc đường bị ướt nên biết được đêm qua trời đã mưa.',
      },
      {
        jp: 'この鳥は目のまわりが白いことから、メジロと呼ばれている。',
        furigana: 'このとりはめのまわりがしろいことから、メジロとよばれている。',
        vi: 'Loài chim này vì quanh mắt có màu trắng nên được gọi là chim mắt trắng (Mejiro).',
      },
    ],
    notes: [
      'Danh từ không dùng の trước ことから mà dùng であることから.',
    ],
  },
  {
    id: 'skm-g22',
    lessonId: 'skm-03',
    pattern: '～おかげで / ～おかげだ',
    meaning: 'Nhờ có…, nhờ vào… (kết quả tốt, biết ơn)',
    connections: [
      'V / Aい (thể thông thường) + おかげで / おかげだ',
      'Aな + な + おかげで',
      'N + の + おかげで',
    ],
    usage:
      'Biểu thị lòng biết ơn hoặc đánh giá tích cực: nhờ nguyên nhân tốt đẹp ở vế trước mà đạt được kết quả tốt ở vế sau.',
    examples: [
      {
        jp: '科学技術が発達したおかげで、我々の生活は便利になった。',
        furigana: 'かがくぎじゅつがはったつしたおかげで、われわれのせいかつはべんりになった。',
        vi: 'Nhờ khoa học kỹ thuật phát triển, đời sống của chúng ta trở nên tiện lợi hơn.',
      },
      {
        jp: '仕事が早く済んだのは、山田さんのおかげです。',
        furigana: 'しごとがはやくすんだのは、やまださんのおかげです。',
        vi: 'Công việc hoàn thành sớm là nhờ có anh Yamada.',
      },
    ],
    notes: [
      'Đôi khi dùng với hàm ý mỉa mai khi kết quả xấu, nhưng trong đa số câu JLPT N3 luôn đi với kết quả tích cực (ngược với せいで).',
    ],
  },
  {
    id: 'skm-g23',
    lessonId: 'skm-03',
    pattern: '～せいだ / ～せいで / ～せいか',
    meaning: 'Tại vì…, do… (kết quả xấu)',
    connections: [
      'V / Aい (thể thông thường) + せいで / せいだ',
      'Aな + な + せいで',
      'N + の + せいで',
    ],
    usage:
      'Quy nguyên nhân dẫn đến kết quả không mong muốn, thất bại hoặc điều đáng tiếc. Dạng ～せいか dùng khi phỏng đoán không chắc chắn ("không biết có phải tại... không mà...").',
    examples: [
      {
        jp: '電車が遅れたせいで、遅刻した。',
        furigana: 'でんしゃがおくれたせいで、ちこくした。',
        vi: 'Vì tàu chậm nên tôi đã đến muộn.',
      },
      {
        jp: '暑いせいか、食欲がない。',
        furigana: 'あついせいか、しょくよくがない。',
        vi: 'Chắc tại trời nóng nên chẳng có cảm giác thèm ăn.',
      },
    ],
    notes: [
      'Luôn gắn với kết quả xấu hoặc không vừa ý. Không dùng cho kết quả đáng mừng.',
    ],
  },
  {
    id: 'skm-g24',
    lessonId: 'skm-03',
    pattern: '～ものだから',
    meaning: 'Tại vì… (dùng để giải thích lý do, phân trần, biện minh)',
    connections: [
      'V / Aい (thể thông thường) + ものだから',
      'Aな + な + ものだから',
      'N + な + ものだから',
    ],
    usage:
      'Thường dùng khi nói lý do có tính chất phân trần, xin lỗi hoặc giải thích nguyên nhân bất khả kháng dẫn đến kết quả ở vế sau. Thể lịch sự là ～ものですから.',
    examples: [
      {
        jp: '事故で電車が遅れたものですから、遅くなってすみません。',
        furigana: 'じこででんしゃがおくれたものですから、おそくなってすみません。',
        vi: 'Do tai nạn nên tàu bị trễ, tôi xin lỗi vì đã đến muộn.',
      },
      {
        jp: '一人っ子なものだから、わがままに育ててしまいました。',
        furigana: 'ひとりっこなものだから、わがままにそだててしまいました。',
        vi: 'Vì là con một nên đã nuông chiều thành hơi ích kỷ.',
      },
    ],
    notes: [
      'Chú ý danh từ đi với な trước ものだから (N + なものだから), khác với ため/おかげ/せい (dùng の). Trong văn nói thân mật có thể rút gọn thành ～もんだから.',
    ],
  },
  {
    id: 'skm-g25',
    lessonId: 'skm-03',
    pattern: 'もしも～なら',
    meaning: 'Nếu…, giả sử như…',
    connections: [
      'もしも + V / Aい / Aな / N (thể ngắn) + なら',
      'もしも + Vたら / ても',
    ],
    usage:
      'Đặt ra giả thiết mạnh hơn hoặc mang tính tưởng tượng nhiều hơn so với もし đơn thuần.',
    examples: [
      {
        jp: 'もしも生まれ変われるなら、男になりたい。',
        furigana: 'もしもうまれかわれるなら、おとこになりたい。',
        vi: 'Nếu được sinh ra một lần nữa thì tôi muốn làm con trai.',
      },
      {
        jp: 'もしも地震が起きても、この家は丈夫だから倒れない。',
        furigana: 'もしもじしんがおきても、このいえはじょうぶだからたおれない。',
        vi: 'Cho dù có xảy ra động đất, ngôi nhà này chắc chắn nên cũng không đổ đâu.',
      },
    ],
    notes: [
      'Cũng có cụm もしもの時 / もしもの事 (trường hợp bất trắc có thể xảy ra).',
    ],
  },
  {
    id: 'skm-g26',
    lessonId: 'skm-03',
    pattern: '～ては / ～では',
    meaning: 'Nếu cứ… thì (sẽ dẫn đến kết quả xấu)',
    connections: ['Vて + は / Vなくて + は', 'Aいくて + は / Aなで + は / Nで + は'],
    usage:
      'Đặt ra một giả thiết hoặc điều kiện mang tính tiêu cực: nếu trạng thái đó tiếp diễn hoặc xảy ra thì vế sau sẽ nảy sinh hậu quả không tốt.',
    examples: [
      {
        jp: 'そんなに遊んでばかりいては、試験に受かりませんよ。',
        furigana: 'そんなにあそんでばかりいては、しけんにうかりませんよ。',
        vi: 'Cứ chơi bời suốt như thế thì không đỗ kỳ thi được đâu.',
      },
      {
        jp: '約束を破っては、誰からも信用されなくなる。',
        furigana: 'やくそくをやぶっては、だれからもしんようされなくなる。',
        vi: 'Nếu phá vỡ lời hứa thì sẽ không còn được ai tin tưởng nữa.',
      },
    ],
    notes: [
      'Trong văn nói thường biến âm thành ～ちゃ / ～じゃ (遊んでばかりいちゃだめだ).',
    ],
  },
  {
    id: 'skm-g27',
    lessonId: 'skm-03',
    pattern: '～さえ～ば',
    meaning: 'Chỉ cần có… thì… / Miễn là… thì…',
    connections: [
      'Vます + さえ + すれば / しなければ',
      'Aいく / Aなで / Nで + さえ + あれば / なければ',
      'N + さえ + Vば / Aいければ / Aななら / Nなら',
    ],
    usage:
      'Nhấn mạnh một điều kiện tối thiểu duy nhất: chỉ cần đáp ứng được điều kiện đó thôi thì vế sau sẽ thành lập.',
    examples: [
      {
        jp: 'お湯を入れさえすれば食べられる便利な食品だ。',
        furigana: 'おゆをいれさえすればたべられるべんりなしょくひんだ。',
        vi: 'Đây là thực phẩm tiện lợi, chỉ cần đổ nước nóng vào là ăn được.',
      },
      {
        jp: '交通が便利でさえあれば、この辺も住みやすいのだが。',
        furigana: 'こうつうがべんりでさえあれば、このへんもすみやすいのだが。',
        vi: 'Chỉ cần giao thông thuận tiện thì khu quanh đây cũng dễ sống đấy.',
      },
      {
        jp: '体さえ丈夫なら、どんな苦労にも耐えられると思う。',
        furigana: 'からださえじょうぶなら、どんなくろうにもたえられると思う。',
        vi: 'Chỉ cần cơ thể khỏe mạnh, tôi nghĩ khó khăn mấy cũng chịu được.',
      },
    ],
    notes: [
      'Ghi nhớ vị trí của さえ khi đi với tính từ/danh từ + あれば: 便利でさえあれば (で trước さえ, あれば sau さえ).',
    ],
  },
  {
    id: 'skm-g28',
    lessonId: 'skm-03',
    pattern: 'たとえ～ても / たとえ～でも',
    meaning: 'Cho dù… đi nữa thì vẫn…',
    connections: ['たとえ + Vても / Aいくても / Aなでも / Nでも'],
    usage:
      'Đặt ra một giả thiết cực đoan hoặc khó khăn ở vế trước để khẳng định lập trường, kết quả ở vế sau không hề thay đổi.',
    examples: [
      {
        jp: '自分で決めた道だから、たとえ失敗しても後悔しない。',
        furigana: 'じぶんできめたみちだから、たとえしっぱいしてもこうかいしない。',
        vi: 'Vì là con đường tự mình quyết định nên dù có thất bại cũng không hối tiếc.',
      },
      {
        jp: 'この仕事は、たとえ困難でも最後まで頑張らなければならない。',
        furigana: 'このしごとは、たとえこんなんでもさいごまでがんばらなければならない。',
        vi: 'Công việc này dù có khó khăn đến mấy vẫn phải cố gắng đến cùng.',
      },
    ],
    notes: [
      'Trong đề JLPT N3, phó từ たとえ luôn cặp với ～ても / ～でも ở cuối vế điều kiện.',
    ],
  },
  {
    id: 'skm-g29',
    lessonId: 'skm-03',
    pattern: 'V1たら、V2',
    meaning: 'Khi V1 xảy ra/hoàn thành thì làm V2',
    connections: ['Vた + ら + V2'],
    usage:
      'Khi một điều kiện tất yếu hoặc thời điểm trong tương lai xảy ra rồi mới thực hiện hành động V2, dùng たら (không dùng ば).',
    examples: [
      {
        jp: '4時になったら、わたしの所へ来てください。',
        furigana: 'よじになったら、わたしのところへきてください。',
        vi: 'Khi nào đến 4 giờ thì hãy tới chỗ tôi.',
      },
      {
        jp: '料理ができたら、すぐ食べましょう。',
        furigana: 'りょうりができたら、すぐたべましょう。',
        vi: 'Món ăn làm xong rồi thì mình ăn ngay nhé.',
      },
    ],
    notes: [
      'Nhấn mạnh trình tự: V1 hoàn thành xong mới đến V2.',
    ],
  },

  // ================= Bài 7-8 =================
  {
    id: 'skm-g30',
    lessonId: 'skm-04',
    pattern: '～ということだ',
    meaning: 'Nghe nói là… (truyền đạt lại thông tin); Có nghĩa là…',
    connections: ['V / Aい / Aな / N (thể thông thường) + ということだ'],
    usage:
      'Dùng để truyền đạt lại nguyên văn thông tin nghe được từ nguồn tin đáng tin cậy (báo chí, dự báo, người khác) hoặc giải thích ý nghĩa.',
    examples: [
      {
        jp: '新聞によると、また地下鉄の運賃が値上げされるということだ。',
        furigana: 'しんぶんによると、またちかてつのうんちんがねあげされるということだ。',
        vi: 'Theo báo nói, giá vé tàu điện ngầm lại sắp bị tăng lên.',
      },
      {
        jp: 'A社の就職には推薦状が必要だということです。',
        furigana: 'Aしゃのしゅうしょくにはすいせんじょうがひつようだということです。',
        vi: 'Nghe nói để xin việc ở công ty A cần phải có thư giới thiệu.',
      },
    ],
    notes: [
      'Khác với ～そうだ (truyền đạt): ～ということだ có thể kết nối với cả thể mệnh lệnh, ý hướng, suy đoán (だろう), cấm đoán.',
    ],
  },
  {
    id: 'skm-g31',
    lessonId: 'skm-04',
    pattern: '～といわれている',
    meaning: 'Mọi người cho rằng…, người ta nói rằng…',
    connections: ['V / Aい / Aな / N (thể thông thường) + と言われている'],
    usage:
      'Diễn đạt nhận định phổ biến trong xã hội, kiến thức chung được nhiều người công nhận.',
    examples: [
      {
        jp: '納豆は体にいいと言われている。',
        furigana: 'なっとうはからだにいいといわれている。',
        vi: 'Người ta cho rằng ăn Natto tốt cho sức khỏe.',
      },
      {
        jp: '今年は黒い服が流行すると言われている。',
        furigana: 'ことしはくろいふくがりゅうこうするといわれている。',
        vi: 'Mọi người cho rằng năm nay trang phục màu đen sẽ thịnh hành.',
      },
    ],
    notes: [
      'Không dùng cho lời đồn cá nhân vừa nghe từ một người bạn cụ thể.',
    ],
  },
  {
    id: 'skm-g32',
    lessonId: 'skm-04',
    pattern: '～とか',
    meaning: 'Nghe nói là… (thông tin gián tiếp, chưa chắc chắn 100%)',
    connections: ['V / Aい / Aな / N (thể thông thường) + とか'],
    usage:
      'Truyền đạt thông tin gián tiếp nghe phong phanh hoặc chưa xác thực hoàn toàn, thường kết thúc câu bằng とか hoặc とか伺いました / 聞きました.',
    examples: [
      {
        jp: '先生は来週、お忙しいとか。お宅に伺うのは、再来週にしませんか。',
        furigana: 'せんせいはらいしゅう、おいそがしいとか。おたくにうかがうのは、さらいしゅうにしませんか。',
        vi: 'Nghe nói tuần sau thầy bận phải không ạ? Để tuần sau nữa em đến thăm nhà thầy nhé.',
      },
      {
        jp: '昨日はこの冬一番の寒さだったとか。',
        furigana: 'きのうはこのふゆいちばんのさむさだったとか。',
        vi: 'Nghe bảo hôm qua là ngày lạnh nhất mùa đông năm nay.',
      },
    ],
    notes: [
      'Khá lịch sự nhưng vẫn giữ sắc thái nhẹ nhàng, không khẳng định chắc nịch.',
    ],
  },
  {
    id: 'skm-g33',
    lessonId: 'skm-04',
    pattern: '～って',
    meaning: 'Nghe nói là… / Bảo là… (văn nói)',
    connections: ['Thể thông thường / Câu trích dẫn + って'],
    usage:
      'Cách nói thân mật trong hội thoại dùng để truyền đạt lại lời người khác nói hoặc thông tin vừa nghe được.',
    examples: [
      {
        jp: '佐藤さんの奥さんは料理の先生だって。',
        furigana: 'さとうさんのおくさんはりょうりのせんせいだって。',
        vi: 'Nghe nói vợ anh Sato là giáo viên nấu ăn đấy.',
      },
      {
        jp: '駅前にタイ料理のレストランができたんだって。行ってみようよ。',
        furigana: 'えきまえにタイりょうりのレストランができたんだって。いってみようよ。',
        vi: 'Nghe nói trước nhà ga mới mở quán ăn Thái đấy. Thử đi xem sao!',
      },
    ],
    notes: [
      'Khi đứng sau danh từ hoặc tính từ đuôi な phải có だ thành だって (先生だって, 暇だって).',
    ],
  },
  {
    id: 'skm-g34',
    lessonId: 'skm-04',
    pattern: '…という',
    meaning: 'Nghe nói là… / Người ta kể lại rằng… (lời đồn, truyền thuyết)',
    connections: ['Thể thông thường + という (ở cuối câu)'],
    usage:
      'Diễn đạt lời đồn hoặc câu chuyện lưu truyền từ xưa trong văn viết. Chỉ dùng dạng nguyên mẫu という (không chia quá khứ といった).',
    examples: [
      {
        jp: 'その僧が去った後、その国は千年の間栄えたという。',
        furigana: 'そのそうがさったあと、そのくにはせんねんのあいださかえたという。',
        vi: 'Người xưa kể lại rằng sau khi nhà sư ấy rời đi, đất nước đó đã phồn thịnh suốt ngàn năm.',
      },
      {
        jp: '彼は卒業後郷里へ帰って母校の教師をしているという。',
        furigana: 'かれはそつぎょうごきょうりへかえってぼこうのきょうしをしているという。',
        vi: 'Nghe nói sau khi tốt nghiệp anh ấy đã về quê làm giáo viên ở trường cũ.',
      },
    ],
    notes: [
      'Thường viết bằng Hiragana (という) và hay xuất hiện trong bài đọc hiểu kể chuyện, lịch sử, truyền thuyết.',
    ],
  },
  {
    id: 'skm-g35',
    lessonId: 'skm-04',
    pattern: '～はずだ / ～はずがない',
    meaning: 'Chắc chắn là… / Chắc chắn không thể… (có căn cứ suy luận)',
    connections: [
      'V / Aい (thể thông thường) + はずだ / はずがない',
      'Aな + な + はずだ / はずがない',
      'N + の + はずだ / はずがない',
    ],
    usage:
      'Dựa trên thông tin, quy luật hoặc logic có sẵn để suy đoán chắc chắn điều gì đó đúng (はずだ) hoặc không thể xảy ra (はずがない).',
    examples: [
      {
        jp: '田中さんは今旅行中だから、家にいないはずだ。',
        furigana: 'たなかさんはいまりょこうちゅうだから、いえにいないはずだ。',
        vi: 'Anh Tanaka đang đi du lịch nên chắc chắn không có ở nhà.',
      },
      {
        jp: 'まじめな山田さんが、無断で休むはずがない。',
        furigana: 'まじめなやまださんが、むだんでやすむはずがない。',
        vi: 'Người chăm chỉ như Yamada thì chắc chắn không thể nào nghỉ không phép được.',
      },
    ],
    notes: [
      'Danh từ nối với はず phải có の (休みの はずだ), tính từ đuôi な phải có な (暇なはずだ).',
    ],
  },
  {
    id: 'skm-g36',
    lessonId: 'skm-04',
    pattern: '～わけがない / ～わけはない',
    meaning: 'Làm gì có chuyện…, không đời nào…',
    connections: ['V / Aい / Aなな / Nの + わけがない / わけはない'],
    usage:
      'Phủ định mạnh mẽ một khả năng dựa trên lý lẽ thông thường ("hoàn toàn không thể nào có chuyện như vậy").',
    examples: [
      {
        jp: 'あんな下手な絵が売れるわけがない。',
        furigana: 'あんなへたなえがうれるわけがない。',
        vi: 'Bức tranh vẽ tệ như thế thì làm gì có chuyện bán được.',
      },
      {
        jp: 'ここは海から遠いので、魚が新鮮なわけはない。',
        furigana: 'ここはうみからとおいので、さかながしんせんなわけはない。',
        vi: 'Chỗ này xa biển nên cá không đời nào tươi được.',
      },
    ],
    notes: [
      'Gần nghĩa với ～はずがない nhưng わけがない nhấn mạnh tính vô lý theo lẽ thường nhiều hơn.',
    ],
  },
  {
    id: 'skm-g37',
    lessonId: 'skm-04',
    pattern: '必ずしも～とは限らない',
    meaning: 'Không nhất định là…, chưa hẳn là…',
    connections: ['必ずしも + V / Aい / Aな(bỏ だ) / N(bỏ だ) + とは限らない'],
    usage:
      'Phủ định một nhận định tuyệt đối: thừa nhận điều đó thường đúng nhưng vẫn có ngoại lệ, không phải lúc nào cũng vậy.',
    examples: [
      {
        jp: 'お金持ちが必ずしも幸福だとは限らない。',
        furigana: 'おかねもちがかならずしもこうふくだとはかぎらない。',
        vi: 'Người giàu chưa hẳn đã hạnh phúc.',
      },
      {
        jp: '高いものが必ずしもいい物だとは限らない。',
        furigana: 'たかいものがかならずしもいいものだとはかぎらない。',
        vi: 'Đồ đắt tiền không hẳn là đồ tốt.',
      },
    ],
    notes: [
      'Phó từ 必ずしも thường đi thành cặp cố định với とは限らない / わけではない ở cuối câu.',
    ],
  },
  {
    id: 'skm-g38',
    lessonId: 'skm-04',
    pattern: '～わけではない / ～わけでもない',
    meaning: 'Không phải là…, không hẳn là… (phủ định bộ phận / giảm nhẹ)',
    connections: ['V / Aい / Aなな / Nの(・である) + わけではない / わけでもない'],
    usage:
      'Làm rõ hoặc giải thích để tránh hiểu lầm: sự thật không hoàn toàn như người nghe nghĩ.',
    examples: [
      {
        jp: '生活に困っているわけではないが、貯金する余裕はない。',
        furigana: 'せいかつにこまっているわけではないが、ちょきんするよゆうはない。',
        vi: 'Cuộc sống không phải là khó khăn nhưng cũng không có dư dả để tiết kiệm.',
      },
      {
        jp: '甘い物が嫌いなわけではありませんが、ダイエットしているんです。',
        furigana: 'あまいものがきらいなわけではありませんが、ダイエットしているんです。',
        vi: 'Không phải tôi ghét đồ ngọt đâu nhưng tôi đang ăn kiêng.',
      },
    ],
    notes: [
      'Rất hay theo sau bởi が / けれど để nêu lý do thực sự đằng sau.',
    ],
  },
  {
    id: 'skm-g39',
    lessonId: 'skm-04',
    pattern: '～ないことはない / ～ないこともない',
    meaning: 'Cũng không phải là không…, vẫn có khả năng…',
    connections: ['Vない + ないことはない', 'Aいくない / Aなでない / Nでない + ことはない'],
    usage:
      'Phủ định kép tạo nghĩa khẳng định yếu hoặc miễn cưỡng ("không phải là hoàn toàn không thể, nhưng còn tùy điều kiện").',
    examples: [
      {
        jp: '難しいが、やり方次第ではできないことはないだろう。',
        furigana: 'むずかしいが、やりかたしだいではできないことはないだろう。',
        vi: 'Tuy khó nhưng tùy cách làm thì cũng không phải là không làm được.',
      },
      {
        jp: 'ちょっと大きくないこともないが、この靴で大丈夫だ。',
        furigana: 'ちょっとおおきくないこともないが、このくつでだいじょうぶだ。',
        vi: 'Cũng hơi rộng một chút nhưng đôi giày này đi ổn rồi.',
      },
    ],
    notes: [
      'Sắc thái dè dặt, không khẳng định 100%, thường kèm điều kiện như やり方次第では hoặc が/けど.',
    ],
  },
  {
    id: 'skm-g40',
    lessonId: 'skm-04',
    pattern: '～ないではいられない / ～ずにはいられない',
    meaning: 'Không thể kìm được…, không thể không…',
    connections: [
      'Vない + ないではいられない',
      'Vない + ずにはいられない (する → せずにはいられない)',
    ],
    usage:
      'Diễn tả cảm xúc hoặc hành động bột phát một cách tự nhiên, dù muốn kìm nén cũng không kìm nổi.',
    examples: [
      {
        jp: '彼のもの真似を見るとおかしくて、笑わないではいられない。',
        furigana: 'かれのものまねをみるとおかしくて、わらわないではいられない。',
        vi: 'Nhìn anh ấy bắt chước buồn cười quá nên tôi không thể nhịn cười được.',
      },
      {
        jp: 'あの映画のラストシーンは感動的で、涙を流さずにはいられなかった。',
        furigana: 'あのえいがのラストシーンはかんどうてきで、なみだをながさずにはいられなかった。',
        vi: 'Cảnh cuối bộ phim đó quá cảm động nên tôi không thể kìm được nước mắt.',
      },
      {
        jp: '車の多い道路で遊んでいる子供を見て、注意せずにはいられなかった。',
        furigana: 'くるまのおおいどうろであそんでいるこどもをみて、ちゅういせずにはいられなかった。',
        vi: 'Nhìn lũ trẻ chơi trên đường nhiều xe cộ, tôi không thể không nhắc nhở.',
      },
    ],
    notes: [
      'Đặc biệt lưu ý động từ nhóm 3 する khi đi với ずにはいられない biến thành せずにはいられない (không phải しず).',
    ],
  },
  {
    id: 'skm-g41',
    lessonId: 'skm-04',
    pattern: '～ことは～が',
    meaning: 'Việc… thì có… thật đấy nhưng…',
    connections: [
      'Vる + ことは + Vる + が',
      'Aい + ことは + Aい + が',
      'Aな + なことは + Aな + だが',
    ],
    usage:
      'Thừa nhận một sự thật hay khả năng ở vế trước, rồi đưa ra một điểm hạn chế hoặc điều trái ngược ở vế sau.',
    examples: [
      {
        jp: 'ピアノは、弾けることは弾けますが、上手くありません。',
        furigana: 'ピアノは、ひけることはひけますが、うまくありません。',
        vi: 'Piano thì chơi được đấy nhưng mà không giỏi.',
      },
      {
        jp: 'このバッグ、高いことは高いけれど、すごく使いやすいよ。',
        furigana: 'このバッグ、たかいことはたかいけれど、すごくつかいやすいよ。',
        vi: 'Cái túi này đắt thì đắt thật, nhưng dùng rất tiện.',
      },
    ],
    notes: [
      'Từ được lặp lại ở hai chỗ phải cùng một từ (弾けることは弾けますが, 高いことは高いけれど).',
    ],
  },

  // ================= Bài 9-10 =================
  {
    id: 'skm-g42',
    lessonId: 'skm-05',
    pattern: '～てほしい / ～てもらいたい',
    meaning: 'Muốn ai đó làm (hoặc không làm) điều gì đó cho mình',
    connections: ['Vて / Vないで + ほしい / もらいたい'],
    usage:
      'Diễn tả mong muốn của người nói đối với hành động của người khác hoặc mong muốn tình huống xảy ra. Người thực hiện hành động đi với trợ từ に.',
    examples: [
      {
        jp: '国へ帰っても日本語を忘れないで欲しい。',
        furigana: 'くにへかえってもにほんごをわすれないでほしい。',
        vi: 'Dù về nước rồi nhưng mong bạn đừng quên tiếng Nhật.',
      },
      {
        jp: '主人に家事を手伝ってほしいと思っています。',
        furigana: 'しゅじんにかじをてつだってほしいとおもっています。',
        vi: 'Tôi mong muốn chồng phụ giúp việc nhà.',
      },
      {
        jp: 'あなたに教えてもらいたいことがあります。',
        furigana: 'あなたにおしえてもらいたいことがあります。',
        vi: 'Tôi có chuyện muốn nhờ bạn chỉ cho.',
      },
    ],
    notes: [
      'Khác với Vたい (bản thân mình muốn làm). Ở dạng phủ định dùng Vないでほしい (không phải Vなくてほしい).',
    ],
  },
  {
    id: 'skm-g43',
    lessonId: 'skm-05',
    pattern: '～(さ)せてもらいたい / ～(さ)せていただきたい / ～(さ)せてほしい',
    meaning: 'Xin phép cho tôi được làm…',
    connections: ['V(thể sai khiến)て + もらいたい / いただきたい / ほしい'],
    usage:
      'Dùng thể sai khiến kết hợp với もらいたい / いただきたい để xin phép một cách lịch sự, khiêm nhường cho bản thân mình thực hiện hành động gì đó.',
    examples: [
      {
        jp: 'すみません。明日は休ませていただきたいのですが。',
        furigana: 'すみません。あしたはやすませていただきたいのですが。',
        vi: 'Xin lỗi, ngày mai cho phép tôi được xin nghỉ ạ.',
      },
      {
        jp: 'その仕事はぜひ私にやらせてください。',
        furigana: 'そのしごとはぜひわたしにやらせてください。',
        vi: 'Công việc đó xin nhất định hãy để tôi làm.',
      },
    ],
    notes: [
      '～させていただきたい lịch sự và trang trọng hơn ～させてもらいたい / させてほしい.',
    ],
  },
  {
    id: 'skm-g44',
    lessonId: 'skm-05',
    pattern: '～たらいいなあ / ～といいなあ',
    meaning: 'Ước gì…, mong sao…',
    connections: [
      'V / Aい / Aな / N (thể ngắn) + といい(のに)なあ',
      'Vたら / Vば + いい(のに)なあ',
    ],
    usage:
      'Bày tỏ mong muốn, nguyện vọng cá nhân về một điều gì đó có thể xảy ra.',
    examples: [
      {
        jp: 'もっと日本語が上手く話せたらいいなあ。',
        furigana: 'もっとにほんごがうまくはなせたらいいなあ。',
        vi: 'Ước gì mình có thể nói tiếng Nhật giỏi hơn.',
      },
      {
        jp: '明日、雨が降らないといいなあ。',
        furigana: 'あした、あめがふらないといいなあ。',
        vi: 'Hy vọng ngày mai trời không mưa.',
      },
    ],
    notes: [
      'Có thể rút gọn なあ thành な hoặc bỏ đi trong câu trần thuật (いいんですが).',
    ],
  },
  {
    id: 'skm-g45',
    lessonId: 'skm-05',
    pattern: '～ばよかった',
    meaning: 'Giá mà đã…, biết thế đã… (tiếc nuối)',
    connections: ['Vば / Vなければ + よかった', 'Vたら / Vなかったら + よかった'],
    usage:
      'Diễn tả sự hối hận, tiếc nuối về một việc đã làm hoặc đã không làm trong quá khứ.',
    examples: [
      {
        jp: '遅刻してしまった。もっと早く家を出ればよかった。',
        furigana: 'ちこくしてしまった。もっとはやくいえをでればよかった。',
        vi: 'Muộn mất rồi. Biết thế mình đã ra khỏi nhà sớm hơn.',
      },
      {
        jp: '山下さんにあんなことを言わなければよかった。',
        furigana: 'やましたさんにあんなことをいわなければよかった。',
        vi: 'Giá mà mình đã không nói với anh Yamashita những điều như thế.',
      },
    ],
    notes: [
      'Nếu muốn diễn đạt tiếc vì ĐÃ LÀM việc gì đó, dùng phủ định + ばよかった (言わなければよかった = giá mà đã không nói).',
    ],
  },
  {
    id: 'skm-g46',
    lessonId: 'skm-05',
    pattern: 'Thể mệnh lệnh & Thể cấm đoán (命令形・禁止形)',
    meaning: 'Hãy làm…! / Cấm không được làm…!',
    connections: [
      'Mệnh lệnh: Nhóm I (う→え: 書け), Nhóm II (る→ろ: 食べろ), Nhóm III (しろ / こい)',
      'Cấm đoán: Vる + な (書くな, 見るな, するな, 来るな)',
    ],
    usage:
      'Dùng để ra lệnh mạnh mẽ hoặc cấm đoán dứt khoát. Sắc thái rất cứng và trực tiếp; thường dùng ở biển báo, khẩu hiệu, thể thao, tình huống khẩn cấp hoặc nam giới thân thiết.',
    examples: [
      {
        jp: '明日までレポートをまとめろ。',
        furigana: 'あしたまでレポートをまとめろ。',
        vi: 'Đến ngày mai phải tóm tắt xong bản báo cáo đấy.',
      },
      {
        jp: '危ないから、ここに物を落とすな。',
        furigana: 'あぶないから、ここにものをおとすな。',
        vi: 'Nguy hiểm nên không được làm rơi đồ ở đây.',
      },
      {
        jp: '「止まれ」「入るな」',
        furigana: '「とまれ」「はいるな」',
        vi: '«Dừng lại» / «Cấm vào» (trên biển báo giao thông).',
      },
    ],
    notes: [
      'Không dùng thể này với cấp trên, khách hàng hay trong giao tiếp lịch sự hàng ngày.',
    ],
  },
  {
    id: 'skm-g47',
    lessonId: 'skm-05',
    pattern: '～こと (mệnh lệnh / quy định)',
    meaning: 'Hãy… / Không được… (quy định, thông báo)',
    connections: ['Vる / Vない + こと'],
    usage:
      'Dùng cuối câu trong nội quy, bảng thông báo, hướng dẫn hoặc lời dặn dò của giáo viên để nêu quy định bắt buộc.',
    examples: [
      {
        jp: 'レポートは来週月曜日に必ず出すこと。遅れないこと。',
        furigana: 'レポートはらいしゅうげつようびにかならずだすこと。おくれないこと。',
        vi: 'Báo cáo thứ Hai tuần sau nhất định phải nộp. Không được muộn.',
      },
      {
        jp: '申込書を書く前に注意書きをよく読むこと。',
        furigana: 'もうしこみしょをかくまえにちゅういがきをよくよむこと。',
        vi: 'Trước khi điền đơn đăng ký hãy đọc kỹ lưu ý.',
      },
    ],
    notes: [
      'Chỉ dùng ở dạng văn viết, nội quy hoặc lời nhắc chung, không dùng để nhờ vả trực tiếp cá nhân như ～てください.',
    ],
  },
  {
    id: 'skm-g48',
    lessonId: 'skm-05',
    pattern: '～べき / ～べきだ / ～べきではない',
    meaning: 'Nên…, cần phải… / Không nên… (lẽ đương nhiên, đạo lý)',
    connections: ['Vる + べきだ / べきではない / べきN (する → するべき / すべき)'],
    usage:
      'Khẳng định điều cần làm hoặc không nên làm xét theo bổn phận, đạo đức, lẽ thường hoặc trách nhiệm.',
    examples: [
      {
        jp: 'どんなに親しい仲でも、借りた物はきちんと返すべきだ。',
        furigana: 'どんなにしたしいなかでも、かりたものはきちんと返すべきだ。',
        vi: 'Dù thân thiết đến đâu, đồ đã mượn thì nên trả lại đàng hoàng.',
      },
      {
        jp: '先生のお宅に、こんな夜中に電話するべきではない。',
        furigana: 'せんせいのおたくに、こんなよなかにでんわするべきではない。',
        vi: 'Không nên gọi điện đến nhà thầy vào lúc nửa đêm thế này.',
      },
      {
        jp: '書く前に注意すべき点を説明します。',
        furigana: 'かくまえにちゅういすべきてんをせつめいします。',
        vi: 'Trước khi viết tôi xin giải thích những điểm cần chú ý.',
      },
    ],
    notes: [
      'する có hai cách kết hợp đều đúng: するべき và すべき (すべき phổ biến hơn). Quá khứ là べきだった ("lẽ ra đã nên...").',
    ],
  },
  {
    id: 'skm-g49',
    lessonId: 'skm-05',
    pattern: '～たらどうか',
    meaning: 'Thử làm… xem sao?',
    connections: ['Vたら + どうか / どうですか / どうでしょうか'],
    usage:
      'Đưa ra lời khuyên hoặc gợi ý nhẹ nhàng cho người nghe thử thực hiện một giải pháp nào đó.',
    examples: [
      {
        jp: '疲れているみたいですね。少し休んだらどうですか。',
        furigana: 'つかれているみたいですね。すこしやすんだらどうですか。',
        vi: 'Trông bạn có vẻ mệt rồi nhỉ. Nghỉ một chút xem sao?',
      },
      {
        jp: '悪いのはそっちですよ。一言謝ったらどうですか。',
        furigana: 'わるいのはそっちですよ。ひとことあやまったらどうですか。',
        vi: 'Lỗi là ở phía bạn đấy. Thử nói một lời xin lỗi xem sao.',
      },
    ],
    notes: [
      'Tránh dùng trực tiếp với cấp trên trừ khi hỏi rất khéo ở dạng ～てはいかがでしょうか.',
    ],
  },

  // ================= Bài 11 =================
  {
    id: 'skm-g50',
    lessonId: 'skm-06',
    pattern: '～ことにしている',
    meaning: 'Quyết định duy trì thói quen / Tự đặt ra quy tắc làm…',
    connections: ['Vる / Vない + ことにしている'],
    usage:
      'Diễn tả một quyết định mang tính thói quen lặp lại hằng ngày/định kỳ của bản thân (phân biệt với ～ことにした là quyết định cho một lần/từ thời điểm này).',
    examples: [
      {
        jp: '毎朝、30分ジョギングすることにしている。',
        furigana: 'まいあさ、30ぷんジョギングすることにしている。',
        vi: 'Mỗi sáng tôi đều duy trì chạy bộ 30 phút.',
      },
      {
        jp: '明日、買い物に行くことにした。',
        furigana: 'あした、かいものにいくことにした。',
        vi: 'Tôi quyết định ngày mai sẽ đi mua sắm.',
      },
    ],
    notes: [
      'Phân biệt: ～ことにしている (thói quen bản thân tự đặt ra) vs ～ことになっている (quy định, lịch trình khách quan của tổ chức/xã hội).',
    ],
  },
  {
    id: 'skm-g51',
    lessonId: 'skm-06',
    pattern: '～ようにする',
    meaning: 'Cố gắng làm / không làm… (nỗ lực tạo thói quen)',
    connections: ['Vる / Vない + ようにする / ようにしている / ようにしてください'],
    usage:
      'Biểu thị sự nỗ lực, rèn luyện để làm hoặc tránh làm một hành động mang tính liên tục. Dạng ～ようにしてください dùng để khuyên hoặc yêu cầu người khác thực hiện đều đặn.',
    examples: [
      {
        jp: '忘れ物をしないようにしましょう。',
        furigana: 'わすれものをしないようにしましょう。',
        vi: 'Hãy cố gắng không để quên đồ nhé.',
      },
      {
        jp: '毎食後、歯を磨くようにしています。',
        furigana: 'まいしょくご、はをみがくようにしています。',
        vi: 'Tôi cố gắng luôn đánh răng sau mỗi bữa ăn.',
      },
    ],
    notes: [
      'Theo tài liệu: ～ようにしてください mang sắc thái chỉ thị/khuyên nhủ đòi hỏi nỗ lực, nên học sinh không dùng với giáo viên, cấp dưới không dùng với cấp trên.',
    ],
  },
  {
    id: 'skm-g52',
    lessonId: 'skm-06',
    pattern: '～ようとする',
    meaning: 'Định làm…, vừa bắt đầu làm… thì…',
    connections: ['V(thể ý hướng) + とする / としている / としたときに'],
    usage:
      'Diễn tả khoảnh khắc chuẩn bị hoặc vừa bắt đầu thực hiện hành động có chủ ý (thường kéo theo một sự việc khác xảy ra ngay lúc đó).',
    examples: [
      {
        jp: '電車に乗ろうとしたときに、ドアが閉まって乗れなかった。',
        furigana: 'でんしゃにのろうとしたときに、ドアがしまってのれなかった。',
        vi: 'Lúc đang định bước lên tàu điện thì cửa đóng sập lại làm tôi không lên được.',
      },
      {
        jp: 'あ、ポチが、あなたの靴をかもうとしているよ。',
        furigana: 'あ、ポチが、あなたのくつをかもうとしているよ。',
        vi: 'Ơ, con Pochi đang định cắn giày của bạn kìa.',
      },
    ],
    notes: [
      'Cũng có dạng phủ định ～ようとしない diễn tả thái độ không chịu/không có ý định làm gì đó.',
    ],
  },
];
