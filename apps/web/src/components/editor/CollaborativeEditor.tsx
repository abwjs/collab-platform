import React, { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { 
  Bold, Italic, Underline as UnderlineIcon, 
  AlignLeft, AlignCenter, 
  Undo, Redo, Share2, MessageSquare,
  FileText, Mail, MoreHorizontal, ChevronLeft,  Printer, 
} from 'lucide-react';
import './C.css';

const colors = ['#958DF1', '#F98181', '#FBBC88', '#FAF594', '#70CFF8', '#94FADB', '#B9F18D'];
const getRandomColor = () => colors[Math.floor(Math.random() * colors.length)];
const getRandomName = () => `用户 ${Math.floor(Math.random() * 100)}`;

const TiptapEditor = ({ provider, ydoc }: { provider: WebsocketProvider; ydoc: Y.Doc }) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ history: false }),
      Collaboration.configure({ document: ydoc }),
      CollaborationCursor.configure({
        provider: provider,
        user: { name: getRandomName(), color: getRandomColor() },
      }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: '开始输入内容...' }),
    ],
  });

  if (!editor) return null;

  return (
    <div className="editor-main-layout">
      {/* 顶部次级工具栏 - 仿 Google Docs */}
      <div className="sub-toolbar">
        <div className="toolbar-group">
          <button onClick={() => editor.chain().focus().undo().run()} className="tool-icon"><Undo size={16} /></button>
          <button onClick={() => editor.chain().focus().redo().run()} className="tool-icon"><Redo size={16} /></button>
          <button className="tool-icon"><Printer size={16} /></button>
        </div>
        <div className="divider-v" />
        <div className="toolbar-group">
          <div className="text-select">100% <span className="arrow-down">▼</span></div>
        </div>
        <div className="divider-v" />
        <div className="toolbar-group font-controls">
          <div className="text-select font-family">普通文本 <span className="arrow-down">▼</span></div>
          <div className="divider-v" />
          <div className="text-select font-name">Arial <span className="arrow-down">▼</span></div>
          <div className="divider-v" />
          <div className="size-control">
            <button className="size-btn">-</button>
            <input type="text" defaultValue="11" className="size-input" />
            <button className="size-btn">+</button>
          </div>
        </div>
        <div className="divider-v" />
        <div className="toolbar-group">
          <button onClick={() => editor.chain().focus().toggleBold().run()} className={`tool-icon ${editor.isActive('bold') ? 'active' : ''}`}><Bold size={16} /></button>
          <button onClick={() => editor.chain().focus().toggleItalic().run()} className={`tool-icon ${editor.isActive('italic') ? 'active' : ''}`}><Italic size={16} /></button>
          <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={`tool-icon ${editor.isActive('underline') ? 'active' : ''}`}><UnderlineIcon size={16} /></button>
        </div>
        <div className="divider-v" />
        <div className="toolbar-group">
          <button onClick={() => editor.chain().focus().setTextAlign('left').run()} className="tool-icon"><AlignLeft size={16} /></button>
          <button onClick={() => editor.chain().focus().setTextAlign('center').run()} className="tool-icon"><AlignCenter size={16} /></button>
        </div>
      </div>

      <div className="workspace-container">
        {/* 左侧大纲栏 */}
        <aside className="outline-sidebar">
          <div className="outline-header">文档分页</div>
          <div className="outline-item active">
            <FileText size={14} />
            <span>标签页 1</span>
            <MoreHorizontal size={14} className="ml-auto opacity-0 hover-show" />
          </div>
          <div className="outline-hint">您添加到文档的标题会显示在此处。</div>
        </aside>

        {/* 纸张区域 */}
        <div className="scroll-area">
          <div className="tiptap-paper" onClick={() => editor.chain().focus().run()}>
            {/* 这里的 Mock 数据是图片中的“快速开始”按钮 */}
            {editor.isEmpty && (
              <div className="quick-start-chips">
                 <button className="chip"><FileText size={16} className="text-blue-500"/> 会议记录</button>
                 <button className="chip"><Mail size={16} className="text-blue-500"/> 邮件草稿</button>
                 <button className="chip"><MoreHorizontal size={16} className="text-gray-500"/> 更多</button>
              </div>
            )}
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default function CollaborativeEditor() {
  const [provider, setProvider] = useState<WebsocketProvider | null>(null);
  const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
  const [status, setStatus] = useState('connecting');

  useEffect(() => {
    const doc = new Y.Doc();
    const wsProvider = new WebsocketProvider('ws://127.0.0.1:3003', 'main-room', doc);
    wsProvider.on('status', (event: { status: string }) => setStatus(event.status));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setYdoc(doc);
    setProvider(wsProvider);
    return () => { wsProvider.destroy(); doc.destroy(); };
  }, []);

  return (
    <div className="google-docs-clone">
      <header className="main-header">
        <div className="header-left">
          <ChevronLeft className="back-btn" />
          <div className="doc-info">
            <div className="doc-title-row">
              <input defaultValue="未命名的协同文档" className="doc-title-input" />
            </div>
            <nav className="doc-menu">
              <span>文件</span><span>编辑</span><span>查看</span><span>插入</span><span>格式</span><span>工具</span><span>扩展</span><span>帮助</span>
              <span className={`status-dot ${status === 'connected' ? 'connected' : ''}`}>
                {status === 'connected' ? '已存入云端' : '连接中...'}
              </span>
            </nav>
          </div>
        </div>
        <div className="header-right">
          <button className="icon-btn"><MessageSquare size={20} /></button>
          <button className="share-btn"><Share2 size={18} /> 共享</button>
          <div className="user-avatar">ME</div>
        </div>
      </header>
      
      {provider && ydoc ? <TiptapEditor provider={provider} ydoc={ydoc} /> : <div className="loading">加载中...</div>}
    </div>
  );
}