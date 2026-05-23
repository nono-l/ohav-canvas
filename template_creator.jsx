const { useState, useEffect, useRef } = React;

const TemplateCreator = () => {
    const [bgFile, setBgFile] = useState(null);
    const [bgImg, setBgImg] = useState(null);
    const [ovFile, setOvFile] = useState(null);
    const [ovImg, setOvImg] = useState(null);
    const [ovParams, setOvParams] = useState({ x: 200, y: 350, scale: 1, rotation: 0, opacity: 1 });
    const [templateName, setTemplateName] = useState('');
    const [creatorName, setCreatorName] = useState('');
    const [saveMessage, setSaveMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const [canvasWidth, setCanvasWidth] = useState(400);
    const [canvasHeight, setCanvasHeight] = useState(700);

    const canvasRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        if (bgFile) {
            const img = new Image();
            img.onload = () => {
                setBgImg(img);
                let newWidth = img.width;
                let newHeight = img.height;
                const maxWidth = 1200;
                const maxHeight = 1600;
                if (newWidth > maxWidth || newHeight > maxHeight) {
                    const ratio = Math.min(maxWidth / newWidth, maxHeight / newHeight);
                    newWidth = Math.floor(newWidth * ratio);
                    newHeight = Math.floor(newHeight * ratio);
                }
                setCanvasWidth(newWidth);
                setCanvasHeight(newHeight);
                setOvParams(prev => ({
                    ...prev,
                    x: Math.floor(newWidth / 2),
                    y: Math.floor(newHeight / 2)
                }));
            };
            img.src = URL.createObjectURL(bgFile);
        }
    }, [bgFile]);

    useEffect(() => {
        if (ovFile) {
            const img = new Image();
            img.onload = () => {
                setOvImg(img);
                // 初回読み込み完了後に状態をリフレッシュ（イベントリスナ再登録のため）
                setIsDragging(false);
                setLastPos({ x: 0, y: 0 });
            };
            img.src = URL.createObjectURL(ovFile);
        }
    }, [ovFile]);

    // レスポンシブ対応（スマホでは縦並び）
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth <= 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const drawCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        if (bgImg) {
            ctx.drawImage(bgImg, 0, 0, canvasWidth, canvasHeight);
        } else {
            ctx.fillStyle = '#f0f0f0';
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
            ctx.fillStyle = '#666';
            ctx.font = '18px sans-serif';
            ctx.fillText('背景画像をアップロードしてください', 70, 340);
        }

        if (ovImg) {
            ctx.save();
            ctx.globalAlpha = ovParams.opacity;
            const w = ovImg.width * ovParams.scale;
            const h = ovImg.height * ovParams.scale;
            ctx.translate(ovParams.x, ovParams.y);
            ctx.rotate((ovParams.rotation * Math.PI) / 180);
            ctx.drawImage(ovImg, -w / 2, -h / 2, w, h);
            ctx.restore();

            // 選択中は青い枠を表示（操作中のみ）
            if (isDragging) {
                ctx.save();
                ctx.strokeStyle = '#0066ff';
                ctx.lineWidth = 3;
                ctx.translate(ovParams.x, ovParams.y);
                ctx.rotate((ovParams.rotation * Math.PI) / 180);
                ctx.strokeRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
                ctx.restore();
            }
        }
    };

    useEffect(() => { drawCanvas(); }, [bgImg, ovImg, ovParams, isDragging, canvasWidth, canvasHeight]);

    // ==================== 新しい操作方式：Canvas全体をタッチパッドとして扱う ====================
    // タップ開始点から移動した「相対量」で画像を動かす（当たり判定不要）

    const handleStart = (clientX, clientY) => {
        const canvas = canvasRef.current;
        if (!canvas || !ovImg) return;

        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        setLastPos({ x, y });
        setIsDragging(true);
    };

    const handleMove = (clientX, clientY) => {
        if (!isDragging || !ovImg) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        // 前回位置からの差分（相対移動）
        const deltaX = x - lastPos.x;
        const deltaY = y - lastPos.y;

        // 画像の位置を更新（相対移動）
        setOvParams(prev => ({
            ...prev,
            x: prev.x + deltaX,
            y: prev.y + deltaY
        }));

        // 次の計算のために現在位置を保存
        setLastPos({ x, y });
    };

    const handleEnd = () => {
        setIsDragging(false);
    };

    // マウス操作
    const handleMouseDown = (e) => {
        handleStart(e.clientX, e.clientY);
    };

    const handleMouseMove = (e) => {
        handleMove(e.clientX, e.clientY);
    };

    const handleMouseUp = () => {
        handleEnd();
    };

    // タッチ操作（スマホ対応）
    const getTouchPos = (e) => {
        const touch = e.touches[0] || e.changedTouches[0];
        return { clientX: touch.clientX, clientY: touch.clientY };
    };

    const handleTouchStart = (e) => {
        e.preventDefault();
        const pos = getTouchPos(e);
        handleStart(pos.clientX, pos.clientY);
    };

    const handleTouchMove = (e) => {
        e.preventDefault();
        const pos = getTouchPos(e);
        handleMove(pos.clientX, pos.clientY);
    };

    const handleTouchEnd = (e) => {
        e.preventDefault();
        handleEnd();
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // マウスイベント
        canvas.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);

        // タッチイベント（パッシブfalseでpreventDefaultを有効に）
        canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
        canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });

        return () => {
            canvas.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);

            canvas.removeEventListener('touchstart', handleTouchStart);
            canvas.removeEventListener('touchmove', handleTouchMove);
            canvas.removeEventListener('touchend', handleTouchEnd);
            canvas.removeEventListener('touchcancel', handleTouchEnd);
        };
    }, [isDragging, lastPos, ovParams, ovImg]);

    const saveTemplate = async () => {
        if (!bgFile || !ovFile) {
            alert('背景画像とオーバーレイ画像を両方アップロードしてください');
            return;
        }

        setIsSaving(true);
        const formData = new FormData();
        formData.append('background', bgFile);
        formData.append('overlay', ovFile);
        formData.append('name', templateName || '無題テンプレート');
        formData.append('creator_name', creatorName || '匿名');
        formData.append('x', ovParams.x);
        formData.append('y', ovParams.y);
        formData.append('scale', ovParams.scale);
        formData.append('rotation', ovParams.rotation);
        formData.append('opacity', ovParams.opacity);

        try {
            const res = await axios.post('/api/save_template.php', formData);
            setSaveMessage('✅ テンプレートをサーバーに保存しました！（ID: ' + res.data.id + '）');
            setTimeout(() => setSaveMessage(''), 5000);
        } catch (err) {
            alert('保存に失敗しました');
        } finally {
            setIsSaving(false);
        }
    };

    return React.createElement('div', { style: { maxWidth: '1000px', margin: '0 auto' } },
        React.createElement('h2', null, '① テンプレート作成モード'),
        React.createElement('p', { style: { color: '#555' } }, 'Canvas全体をタッチパッドのように操作できます（スケール変更後も安定）'),

        React.createElement('div', { 
            style: { 
                display: 'flex', 
                gap: '30px', 
                marginTop: '25px',
                flexDirection: isMobile ? 'column' : 'row'
            } 
        },
            React.createElement('div', { style: { width: isMobile ? '100%' : '320px' } },
                React.createElement('h3', null, '背景画像'),
                React.createElement('input', { type: 'file', accept: 'image/*', onChange: e => setBgFile(e.target.files[0]) }),
                
                React.createElement('h3', { style: { marginTop: '20px' } }, 'オーバーレイ画像'),
                React.createElement('input', { type: 'file', accept: 'image/*', onChange: e => setOvFile(e.target.files[0]) }),

                React.createElement('div', { style: { marginTop: '20px' } },
                    React.createElement('label', null, 'テンプレート名（任意）'),
                    React.createElement('input', { 
                        type: 'text', 
                        value: templateName, 
                        onChange: e => setTemplateName(e.target.value), 
                        placeholder: '例: 夏祭りテンプレート',
                        style: { width: '100%', padding: '10px', marginTop: '6px' } 
                    })
                ),

                React.createElement('div', { style: { marginTop: '15px' } },
                    React.createElement('label', null, '作者名（自動保存されます）'),
                    React.createElement('input', { 
                        type: 'text', 
                        value: creatorName, 
                        onChange: e => setCreatorName(e.target.value), 
                        placeholder: '例: 〇〇V',
                        style: { width: '100%', padding: '10px', marginTop: '6px' } 
                    }),
                    React.createElement('div', { style: { fontSize: '11px', color: '#888', marginTop: '4px' } }, 
                        '一度入力すれば次回から自動で入ります')
                ),

                ovImg && React.createElement('div', { style: { marginTop: '25px', background: '#f8f9fa', padding: '18px', borderRadius: '10px' } },
                    React.createElement('h4', { style: { marginTop: 0 } }, 'オーバーレイ調整'),
                    React.createElement('div', { style: { margin: '12px 0' } }, 
                        'スケール: ', React.createElement('input', { type: 'range', min: '0.3', max: '3', step: '0.1', value: ovParams.scale, onChange: e => setOvParams(p => ({...p, scale: +e.target.value})) })
                    ),
                    React.createElement('div', { style: { margin: '12px 0' } }, 
                        '回転: ', React.createElement('input', { type: 'range', min: '-180', max: '180', step: '5', value: ovParams.rotation, onChange: e => setOvParams(p => ({...p, rotation: +e.target.value})) })
                    ),
                    React.createElement('div', { style: { margin: '12px 0' } }, 
                        '不透明度: ', React.createElement('input', { type: 'range', min: '0', max: '1', step: '0.05', value: ovParams.opacity, onChange: e => setOvParams(p => ({...p, opacity: +e.target.value})) })
                    ),
                    
                    React.createElement('button', {
                        onClick: saveTemplate,
                        disabled: isSaving,
                        style: { marginTop: '15px', width: '100%', padding: '14px', background: '#4CAF50', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px' }
                    }, isSaving ? '保存中...' : 'この設定でテンプレートを保存'),
                    
                    saveMessage && React.createElement('p', { style: { color: 'green', marginTop: '12px', textAlign: 'center', fontWeight: 'bold' } }, saveMessage)
                )
            ),

            React.createElement('div', { style: { width: isMobile ? '100%' : 'auto' } },
                React.createElement('h3', { style: { textAlign: 'center' } }, 
                    `プレビュー (${canvasWidth} × ${canvasHeight})`
                ),
                React.createElement('canvas', {
                    ref: canvasRef,
                    width: canvasWidth,
                    height: canvasHeight,
                    style: { 
                        border: '3px solid #333', 
                        borderRadius: '12px', 
                        boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                        maxWidth: '100%',
                        height: 'auto',
                        touchAction: 'none',
                        cursor: isDragging ? 'grabbing' : 'grab'
                    }
                }),
                React.createElement('p', { style: { textAlign: 'center', fontSize: '13px', color: '#666', marginTop: '8px' } }, 
                    isDragging ? '移動中...' : 'Canvas上で指をスライドして画像を動かす（タッチパッド方式）')
            )
        )
    );
};

window.TemplateCreator = TemplateCreator;