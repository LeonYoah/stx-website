import React, {useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';

const pages = [
  {title: '文档总览', group: '文档中心', text: '选择阅读路径，查找安装、主机、集群和告警文档', to: '/docs/'},
  {title: '快速部署', group: '快速入门', text: 'Linux 安装、离线安装、Docker Compose、Kubernetes Helm 安装与默认端口', to: '/docs/get-started/quick-start'},
  {title: '升级指南', group: '快速入门', text: 'Web UI 自升级、Docker Compose 与 Helm 升级、同步落后 Agent', to: '/docs/get-started/upgrade'},
  {title: '系统架构', group: '架构与设计', text: 'STX Server、stx-agent、stx-java-proxy、Kubernetes 无 Agent 与默认端口', to: '/docs/architecture/overview'},
  {title: 'CLI 设计', group: '架构与设计', text: '登录、命名空间、Kubernetes CLI、只读命令、写入确认与审计', to: '/docs/architecture/cli'},
  {title: '令牌管理', group: '架构与设计', text: '签发 stx_ 令牌，给 CLI、脚本和调度 Worker 使用', to: '/docs/architecture/token-management'},
  {title: '概览与选型', group: '主机与集群', text: '接底座、建集群、跑作业三步模型，物理机 vs K8s Session vs K8s Application 选型', to: '/docs/host-cluster/overview'},
  {title: '主机管理', group: '主机与集群', text: '接入物理机 / 虚拟机或 Kubernetes 运行底座', to: '/docs/host-cluster/host-management'},
  {title: '物理机 / 虚拟机', group: '主机管理', text: '创建物理机主机、安装 stx-agent、K8s 控制面接入集群外主机、心跳与关联规则', to: '/docs/host-cluster/hosts/physical-vm'},
  {title: 'Kubernetes 主机', group: '主机管理', text: '直连集群网络、集群外入口、local 自动接入、双命名空间、stx-rbac.yaml 与凭据签发', to: '/docs/host-cluster/hosts/kubernetes'},
  {title: '集群管理', group: '主机与集群', text: '三页签视图、部署模式对比、集群架构与批量删除', to: '/docs/host-cluster/cluster-management'},
  {title: '物理机 / 虚拟机（Standalone）', group: '集群管理', text: '纳管已有进程、一键安装、版本升级与配置合并', to: '/docs/host-cluster/clusters/standalone'},
  {title: 'Kubernetes Session', group: '集群管理', text: '常驻容器集群、托管部署、纳管扫描、伴生 stx-java-proxy、镜像升级与删除边界', to: '/docs/host-cluster/clusters/k8s-session'},
  {title: 'Kubernetes Application', group: '集群管理', text: '按作业隔离模板、两栏权限预检、单文件覆盖、5801 REST V1 与双层回收', to: '/docs/host-cluster/clusters/k8s-application'},
  {title: '调试工作台', group: '作业', text: '执行模式切换、连接器模板、测试连接、DAG、预览、Application 运行覆盖与发布', to: '/docs/workbench/overview'},
  {title: 'DolphinScheduler 外部调度', group: '作业', text: '把已发布任务推成 Dolphin SHELL 节点', to: '/docs/workbench/dolphin-scheduler'},
  {title: '安装包管理', group: '安装包与插件', text: 'SeaTunnel 安装包、离线资产包与容器镜像仓库管理', to: '/docs/packages-plugins/package-management'},
  {title: '插件市场', group: '安装包与插件', text: '浏览连接器、附带依赖安装，以及 K8s 不可变镜像只读边界', to: '/docs/packages-plugins/plugin-marketplace'},
  {title: '内置监控与大盘', group: '告警与诊断', text: '引擎指标采集、首页大盘、TSDB 容量与保留策略', to: '/docs/alerts-diagnostics/builtin-monitoring'},
  {title: '告警中心', group: '告警与诊断', text: '告警状态、确认、静默和通知策略', to: '/docs/alerts-diagnostics/alert-center'},
  {title: '错误', group: '告警与诊断', text: 'SeaTunnel 日志 ERROR、错误组、频次和已有方案', to: '/docs/alerts-diagnostics/error-center'},
  {title: '巡检与报告', group: '告警与诊断', text: '发起巡检、查看诊断包和离线报告', to: '/docs/alerts-diagnostics/diagnostic-report'},
  {title: '经验库', group: '告警与诊断', text: '查找和记录已验证的处理方法', to: '/docs/alerts-diagnostics/troubleshooting-memory'},
];

const pagesEn = [
  {title: 'Docs overview', group: 'Documentation', text: 'Start here and browse by topic', to: '/docs/'},
  {title: 'Quick deploy', group: 'Getting started', text: 'Linux, offline, Docker Compose, and Kubernetes Helm install', to: '/docs/get-started/quick-start'},
  {title: 'Upgrade guide', group: 'Getting started', text: 'Web UI self-upgrade, Docker Compose, Helm upgrade, and Agent rollout', to: '/docs/get-started/upgrade'},
  {title: 'System architecture', group: 'Architecture', text: 'STX Server, stx-agent, Kubernetes agentless architecture, and default ports', to: '/docs/architecture/overview'},
  {title: 'STX CLI', group: 'Architecture', text: 'Sign-in, namespaces, Kubernetes CLI, confirmation, and audit records', to: '/docs/architecture/cli'},
  {title: 'Token management', group: 'Architecture', text: 'Issue stx_ tokens for CLI, scripts, and scheduler workers', to: '/docs/architecture/token-management'},
  {title: 'Overview & choosing a mode', group: 'Hosts & clusters', text: 'Three-step model and choosing between Standalone, K8s Session, and K8s Application', to: '/docs/host-cluster/overview'},
  {title: 'Host management', group: 'Hosts & clusters', text: 'Onboard physical/VM or Kubernetes infrastructure', to: '/docs/host-cluster/host-management'},
  {title: 'Physical & VM', group: 'Host management', text: 'Register Linux hosts, install stx-agent, external VMs with K8s STX, heartbeats', to: '/docs/host-cluster/hosts/physical-vm'},
  {title: 'Kubernetes hosts', group: 'Host management', text: 'Direct Cluster Network, External Endpoint, local auto-register, rbac.yaml, credentials', to: '/docs/host-cluster/hosts/kubernetes'},
  {title: 'Cluster management', group: 'Hosts & clusters', text: 'Three tabs, deployment modes, cluster architectures, and batch delete', to: '/docs/host-cluster/cluster-management'},
  {title: 'Physical & VM (Standalone)', group: 'Cluster management', text: 'Adopt processes, one-click install, and config-merge upgrade', to: '/docs/host-cluster/clusters/standalone'},
  {title: 'Kubernetes Session', group: 'Cluster management', text: 'Persistent K8s clusters, managed deploy, adopt scan, stx-java-proxy, image upgrade, deletion', to: '/docs/host-cluster/clusters/k8s-session'},
  {title: 'Kubernetes Application', group: 'Cluster management', text: 'Per-job isolation templates, two-column precheck, overrides, 5801 REST V1, TTL cleanup', to: '/docs/host-cluster/clusters/k8s-application'},
  {title: 'Debug workbench', group: 'Jobs', text: 'Execution mode selector, templates, connection tests, DAG, preview, and Application overrides', to: '/docs/workbench/overview'},
  {title: 'DolphinScheduler', group: 'Jobs', text: 'Push a published job as a DolphinScheduler SHELL node', to: '/docs/workbench/dolphin-scheduler'},
  {title: 'Package Management', group: 'Packages & Plugins', text: 'SeaTunnel archives, offline bundles, and container registries', to: '/docs/packages-plugins/package-management'},
  {title: 'Plugin Marketplace', group: 'Packages & Plugins', text: 'Browse connectors, attach dependencies, and K8s immutable image boundaries', to: '/docs/packages-plugins/plugin-marketplace'},
  {title: 'Built-in monitoring & dashboards', group: 'Alerts & diagnostics', text: 'Engine metrics scraping, home dashboards, TSDB capacity and retention', to: '/docs/alerts-diagnostics/builtin-monitoring'},
  {title: 'Alert center', group: 'Alerts & diagnostics', text: 'Review alerts and notification policies', to: '/docs/alerts-diagnostics/alert-center'},
  {title: 'Errors', group: 'Alerts & diagnostics', text: 'Inspect grouped errors and event samples', to: '/docs/alerts-diagnostics/error-center'},
  {title: 'Inspection & report', group: 'Alerts & diagnostics', text: 'Run an inspection and read the offline report', to: '/docs/alerts-diagnostics/diagnostic-report'},
  {title: 'Experience library', group: 'Alerts & diagnostics', text: 'Find verified troubleshooting steps', to: '/docs/alerts-diagnostics/troubleshooting-memory'},
];

export default function DocsSearch({isEnglish}: {isEnglish: boolean}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const normalized = query.trim().toLocaleLowerCase();
  const availablePages = isEnglish ? pagesEn : pages;
  const results = normalized
    ? availablePages.filter(page => `${page.title} ${page.group} ${page.text}`.toLocaleLowerCase().includes(normalized))
    : availablePages;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(current => !current);
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  function keepFocus(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab') return;
    const items = dialogRef.current?.querySelectorAll<HTMLElement>('input, button, a[href]');
    if (!items?.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function close() {
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  }

  return <>
    <button ref={triggerRef} type="button" className="stx-doc-search-trigger" onClick={() => setOpen(true)} aria-label={isEnglish ? 'Search documentation' : '搜索文档'}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
      <span>{isEnglish ? 'Search' : '搜索文档'}</span><kbd>⌘ K</kbd>
    </button>
    {open && <div className="stx-doc-search-backdrop" onMouseDown={event => {if (event.target === event.currentTarget) close();}}>
      <section ref={dialogRef} onKeyDown={keepFocus} className="stx-doc-search-dialog" role="dialog" aria-modal="true" aria-label={isEnglish ? 'Search documentation' : '搜索文档'}>
        <div className="stx-doc-search-field">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
          <input ref={inputRef} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {
            if (event.key === 'Enter' && results[0]) {
              const first = document.querySelector<HTMLAnchorElement>('.stx-doc-search-results a');
              first?.click();
              close();
            }
          }} placeholder={isEnglish ? 'Search titles and topics…' : '搜索标题或主题…'} />
          <button type="button" onClick={close} aria-label={isEnglish ? 'Close' : '关闭搜索'}>Esc</button>
        </div>
        <div className="stx-doc-search-results">
          {results.length ? results.map(page => <Link to={page.to} key={page.to} onClick={close}>
            <span>{page.group}</span><strong>{page.title}</strong><small>{page.text}</small>
          </Link>) : <p>{isEnglish ? 'No matching pages' : '没有找到相关文档'}</p>}
        </div>
        <div className="stx-doc-search-foot">{isEnglish ? 'Enter to open · Esc to close' : '回车打开第一项 · Esc 关闭'}</div>
      </section>
    </div>}
  </>;
}
