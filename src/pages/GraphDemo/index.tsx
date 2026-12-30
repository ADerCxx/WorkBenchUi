import FlowGraph from '@/components/FlowGraph';
import { PATHS } from '@/router/paths';
import { Link } from 'react-router-dom';
import styles from './index.less';
import { MOCK_GRAPH_EDGES, MOCK_GRAPH_NODES } from './mockGraph';

/**
 * 关系图样式示例页：只用于验收 FlowGraph，不接分析业务。
 */
function GraphDemo() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.heading}>关系图组件</h1>
        <Link to={PATHS.home} className={styles.back}>
          返回首页
        </Link>
      </header>
      <div className={styles.stage}>
        <FlowGraph nodes={MOCK_GRAPH_NODES} edges={MOCK_GRAPH_EDGES} />
      </div>
    </div>
  );
}

export default GraphDemo;
