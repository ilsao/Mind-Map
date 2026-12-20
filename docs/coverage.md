# 期末教材索引

下表的章節連結會開啟閱讀模式。來源編號沿用各門課的 course.yaml，頁碼是 PDF 檔內頁序。各節保留教材命題，另外標示補充說明與推導。

## 演算法期末

| 章節 | 小節數 | 內容與來源 |
|---|---:|---|
| [貪心選擇與編碼](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/greedy) | 5 | 如何把任一最佳解換成包含貪心選擇的最佳解？ pdf-0 |
| [Matroid 與排程](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/matroids) | 9 | 分清極大與最大，再從三套公理理解加權貪心的充分性和必要性。 pdf-0 |
| [Kruskal 與並查集](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/trees) | 6 | 先用割證明選邊安全，再用代表元快速判斷是否成環。 pdf-0、pdf-6、pdf-7 |
| [動態規劃](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/dp) | 7 | 每題先寫出狀態、邊界和遞迴式，再證明轉移雙向成立，最後回推解。 pdf-1 |
| [圖走訪與 DFS](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/traversal) | 10 | BFS 用佇列控制距離，DFS 用呼叫堆疊控制祖先關係。 pdf-2、pdf-3、pdf-8 |
| [DAG、SCC 與割點](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/applications) | 9 | 先判斷有向或無向。前者利用完成時間，後者記錄子樹能回到的最早祖先。 pdf-4、pdf-5、pdf-9 |
| [加權圖與 Bellman–Ford](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/paths) | 6 | 由合法走法見證建立上界，再以最短前綴證明每輪鬆弛的進度。 pdf-10 |
| [Dijkstra 與 Floyd–Warshall](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/shortest) | 6 | 比較已確定集合與允許中繼點集合。哪一種能處理負邊？何時可以回推路徑？ pdf-11、pdf-12 |
| [最大流與最小割](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/flow) | 9 | 用割給流值上界，以殘餘可達集合取得等號。正確性和終止性分開證明。 pdf-13 |
| [NP 完全性與圖歸約](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/np) | 9 | 從 CNF-SAT 到 3-SAT，再到 Clique、Independent Set 和 Vertex Cover。每一步都要證明 YES 當且僅當 YES。 pdf-14 |
| [Subset Sum 與數值歸約](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/numeric) | 6 | 把條件編入獨立數位。證明不進位後才能逐欄讀出解，再用位元長度估計轉換成本。 pdf-14、pdf-15 |

### 演算法期末來源

- `pdf-0`　15-GreedyAlgorithms.pdf
- `pdf-1`　16-DynamicProgramming.pdf
- `pdf-2`　17-1-BFS_Shortest_Path_Handout.pdf
- `pdf-3`　17-2-DFS_Theorems_Handout.pdf
- `pdf-4`　17-3-Topological_Sort_Handout.pdf
- `pdf-5`　17-5-Biconnected_Components_Articulation_Points_Handout.pdf
- `pdf-6`　17-6-Kruskal_MST_Handout.pdf
- `pdf-7`　17-7-Disjoint_Set_Union_Find_Handout.pdf
- `pdf-9`　18-DFS-Applications.pdf
- `pdf-10`　19-1-Bellman_Ford_Shortest_Path_Handout.pdf
- `pdf-11`　19-2-Dijkstra_Shortest_Path_Handout.pdf
- `pdf-12`　19-3-Floyd_Warshall_All_Pairs_Shortest_Path_Handout.pdf
- `pdf-13`　20-Max_Flow_Min_Cut_Handout.pdf
- `pdf-14`　21-NP_Completeness_Handout.pdf
- `pdf-15`　21-Partition_Subset_Sum_Knapsack_Handout.pdf
- `pdf-8`　17-GraphTraversal.pdf

## 機率期末

| 章節 | 小節數 | 內容與來源 |
|---|---:|---|
| [8.1 雙變量聯合分布](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/bivariate) | 9 | 本節涵蓋聯合機率質量函數、邊際機率質量函數、離散函數的期望、聯合機率密度函數、邊際機率密度、聯合分布函數、平面上的均勻選點、連續函數的期望、期望可加性。 slides-8 |
| [8.2 獨立與條件分布](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/independence) | 8 | 本節涵蓋獨立的事件定義、CDF 的獨立判準、PMF 的獨立判準、獨立變數的函數、獨立時乘積的期望、密度的獨立判準、條件 PMF 與條件期望、條件密度與條件期望。 slides-8 |
| [8.3 變數變換與摺積](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/transform) | 3 | 本節涵蓋一對一變換與 Jacobian、摺積、Convolution Theorem。 slides-8 |
| [9.1 多變量分布](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/multi) | 11 | 本節涵蓋多變量聯合 PMF、多變量超幾何分布、獨立隨機變數族、多變量 PMF 分解、多變量離散期望、多變量聯合密度、多變量密度分解、多變量連續期望、獨立指數分布的最小值、空間均勻選點、條件密度連鎖法則。 slides-9 |
| [9.2 次序統計量與多項分布](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/order) | 7 | 本節涵蓋Random Sample、Order Statistics、第 k 小的 CDF 與 PDF、兩個排名的聯合密度、全部排名的聯合密度、Multinomial Distribution、多項分布的邊際。 slides-9 |
| [10.1 期望與共變異數](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/moments) | 9 | 本節涵蓋期望的線性、有限和與無窮和、尾和公式、Cauchy–Schwarz Inequality、二階矩下界、Covariance、線性組合的變異數、多變量變異數公式、樣本平均的期望與變異數。 slides-10 |
| [10.2 相關係數](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/correlation) | 3 | 本節涵蓋Correlation Coefficient、標準化和差的變異數、相關係數界限與等號。 slides-10 |
| [10.3 條件期望與隨機和](https://ilsao.github.io/Mind-Map/study.html#/prob-final/read/conditional) | 10 | 本節涵蓋條件期望、全期望定理、Wald’s Equation、隨機和的變異數、全機率公式、事件及補事件的期望分解、有限分割下的期望、條件變異數、全變異數定理、雙變量常態分布。 slides-10 |

### 機率期末來源

- `slides-8`　08-Bivariate Distributions.pdf · Ying-ping Chen, NYCU
- `slides-9`　09-Multivariate Distributions.pdf · Ying-ping Chen, NYCU
- `slides-10`　10-More Expectations and Variances.pdf · Ying-ping Chen, NYCU

## 核對界線

機率以第 8–10 章 45 個編號項目為檢查基準，另納入未編號的命題、範例與推導。演算法優先依講義編排，投影片補充課堂例子與沒有獨立講義的主題。Tarjan 攤銷界依 17-7 第 5 頁提供證明概要，Cook–Levin 依 21-NP 第 2 頁作為引用結果。

測試檢查各小節的頁碼、考綱歸屬、證明與虛擬碼，以及機率編號和起始頁。這些檢查無法判定每個推論是否正確，也無法判定是否已涵蓋投影片中的每個細節。
