import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// 文档区使用常驻分组标题；页面入口只出现一次。
const section = (zh: string, en: string) => ({
  type: 'html' as const,
  className: 'stx-sidebar-section',
  value: `<span lang="zh-CN">${zh}</span><span lang="en">${en}</span>`,
});

const sidebars: SidebarsConfig = {
  docsSidebar: [
    {type: 'doc', id: 'index', label: '文档总览'},
    section('快速入门', 'Getting started'),
    'get-started/quick-start',
    'get-started/upgrade',
    section('架构与设计', 'Architecture'),
    'architecture/overview',
    'architecture/cli',
    'architecture/token-management',
    section('主机与集群', 'Hosts & clusters'),
    'host-cluster/overview',
    {
      type: 'category',
      label: '主机管理',
      collapsed: false,
      link: {type: 'doc', id: 'host-cluster/host-management'},
      items: [
        'host-cluster/hosts/physical-vm',
        'host-cluster/hosts/kubernetes',
      ],
    },
    {
      type: 'category',
      label: '集群管理',
      collapsed: false,
      link: {type: 'doc', id: 'host-cluster/cluster-management'},
      items: [
        'host-cluster/clusters/standalone',
        'host-cluster/clusters/k8s-session',
        'host-cluster/clusters/k8s-application',
      ],
    },
    section('作业', 'Jobs'),
    'workbench/overview',
    'workbench/dolphin-scheduler',
    section('安装包与插件', 'Packages & plugins'),
    'packages-plugins/package-management',
    'packages-plugins/plugin-marketplace',
    section('告警与诊断', 'Alerts & diagnostics'),
    'alerts-diagnostics/builtin-monitoring',
    'alerts-diagnostics/alert-center',
    'alerts-diagnostics/error-center',
    'alerts-diagnostics/diagnostic-report',
    'alerts-diagnostics/troubleshooting-memory',
  ],
};

export default sidebars;
