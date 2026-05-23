const { useState, useEffect, useRef } = React;

const TemplateUser = () => {
    const [userImageFile, setUserImageFile] = useState(null);
    const [userImg, setUserImg] = useState(null);
    const [userParams, setUserParams] = useState({ x: 200, y: 350, scale: 1, rotation: 0, opacity: 1 });

    const [templates, setTemplates] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [templateBgImg, setTemplateBgImg] = useState(null);
    const [templateOvImg, setTemplateOvImg] = useState(null);

    const [canvasWidth, setCanvasWidth] = useState(400);
    const [canvasHeight, setCanvasHeight] = useState(700);

    const canvasRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
    const [isMobile, setIsMobile] = useState(false);

    const fetchTemplates = async () => {
        try {
            const res = await axios.get('/api/templates.php');
            setTemplates(res.data);
        } catch (e) {
            console.error('テンプレート取得失敗', e);
        }
    };

    useEffect(() => {
        fetchTemplates();
    }, []);

    // レスポンシブ対応（スマホでは縦並び）
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth <= 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        if (userImageFile) {
            const img = new Image();
            img.onload = () => setUserImg(img);
            img.src = URL.createObjectURL(userImageFile);
        }
    }, [userImageFile]);

    useEffect(() => {
        if (!selectedTemplate) return;

        const bg = new Image();
        bg.onload = () => {
            setTemplateBgImg(bg);
            let newWidth = bg.width;
            let newHeight = bg.height;
            const maxWidth = 1200;
            const maxHeight = 1600;
            if (newWidth > maxWidth || newHeight > maxHeight) {
                const ratio = Math.min(maxWidth / newWidth, maxHeight / newHeight);
                newWidth = Math.floor(newWidth * ratio);
                newHeight = Math.floor(newHeight * ratio);
            }
            setCanvasWidth(newWidth);
            setCanvasHeight(newHeight);
            setUserParams(prev => ({
                ...prev,
                x: Math.floor(newWidth / 2),
                y: Math.floor(newHeight / 2)
            }));
        };
        bg.src = selectedTemplate.background_url;

        const ov = new Image();
        ov.onload = () => setTemplateOvImg(ov);
        ov.src = selectedTemplate.overlay_url;
    }, [selectedTemplate]);

    const drawCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        if (templateBgImg) {
            ctx.drawImage(templateBgImg, 0, 0, canvasWidth, canvasHeight);
        } else {
            ctx.fillStyle = '#f8f9fa';
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
            ctx.fillStyle = '#666';
            ctx.font = '16px sans-serif';
            ctx.fillText('テンプレートを選択してください', 85, 340);
        }

        if (userImg) {
            ctx.save();
            ctx.globalAlpha = userParams.opacity;
            const w = userImg.width * userParams.scale;
            const h = userImg.height * userParams.scale;
            ctx.translate(userParams.x, userParams.y);
            ctx.rotate((userParams.rotation * Math.PI) / 180);
            ctx.drawImage(userImg, -w / 2, -h / 2, w, h);
            ctx.restore();

            if (isDragging) {
                ctx.save();
                ctx.strokeStyle = '#ff6600';
                ctx.lineWidth = 3;
                ctx.translate(userParams.x, userParams.y);
                ctx.rotate((userParams.rotation * Math.PI) / 180);
                ctx.strokeRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
                ctx.restore();
            }
        }

        if (templateOvImg && selectedTemplate) {
            ctx.save();
            ctx.globalAlpha = selectedTemplate.overlay_opacity || 1;
            const w = templateOvImg.width * (selectedTemplate.overlay_scale || 1);
            const h = templateOvImg.height * (selectedTemplate.overlay_scale || 1);
            ctx.translate(selectedTemplate.overlay_x || 200, selectedTemplate.overlay_y || 350);
            ctx.rotate(((selectedTemplate.overlay_rotation || 0) * Math.PI) / 180);
            ctx.drawImage(templateOvImg, -w / 2, -h / 2, w, h);
            ctx.restore();
        }
    };

    useEffect(() => { drawCanvas(); }, [userImg, userParams, selectedTemplate, templateBgImg, templateOvImg, isDragging, canvasWidth, canvasHeight]);

    // ==================== 新しい操作方式：Canvas全体をタッチパッドとして扱う ====================
    // タップ開始点から移動した「相対量」で自分の画像を動かす（当たり判定完全不要）

    const handleStart = (clientX, clientY) => {
        const canvas = canvasRef.current;
        if (!canvas || !userImg) return;

        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        setLastPos({ x, y });
        setIsDragging(true);
    };

    const handleMove = (clientX, clientY) => {
        if (!isDragging || !userImg) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        // 前回位置からの差分（相対移動）
        const deltaX = x - lastPos.x;
        const deltaY = y - lastPos.y;

        // 画像の位置を更新
        setUserParams(prev => ({
            ...prev,
            x: prev.x + deltaX,
            y: prev.y + deltaY
        }));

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

    // タッチ操作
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

        canvas.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);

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
    }, [isDragging, lastPos, userParams]);

    const downloadResult = () => {
        const canvas = canvasRef.current;
        if (!canvas || !userImg || !selectedTemplate) {
            alert('自分の画像とテンプレートを選択してください');
            return;
        }

        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = canvasWidth;
        exportCanvas.height = canvasHeight + 60;
        const ctx = exportCanvas.getContext('2d');

        if (templateBgImg) ctx.drawImage(templateBgImg, 0, 0, canvasWidth, canvasHeight);

        if (userImg) {
            ctx.save();
            ctx.globalAlpha = userParams.opacity;
            const w = userImg.width * userParams.scale;
            const h = userImg.height * userParams.scale;
            ctx.translate(userParams.x, userParams.y);
            ctx.rotate((userParams.rotation * Math.PI) / 180);
            ctx.drawImage(userImg, -w / 2, -h / 2, w, h);
            ctx.restore();
        }

        if (templateOvImg && selectedTemplate) {
            ctx.save();
            ctx.globalAlpha = selectedTemplate.overlay_opacity || 1;
            const w = templateOvImg.width * (selectedTemplate.overlay_scale || 1);
            const h = templateOvImg.height * (selectedTemplate.overlay_scale || 1);
            ctx.translate(selectedTemplate.overlay_x || 200, selectedTemplate.overlay_y || 350);
            ctx.rotate(((selectedTemplate.overlay_rotation || 0) * Math.PI) / 180);
            ctx.drawImage(templateOvImg, -w / 2, -h / 2, w, h);
            ctx.restore();
        }

        const ts = new Date().toLocaleString('ja-JP');
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = '#333';
        ctx.fillText(`テンプレート: ${selectedTemplate.name || '無題'}`, 15, canvasHeight + 22);
        ctx.fillText(`作者: ${selectedTemplate.creator_name || '匿名'}`, 15, canvasHeight + 42);
        ctx.fillText(ts, canvasWidth - ctx.measureText(ts).width - 15, canvasHeight + 42);

        exportCanvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ohav_${Date.now()}.png`;
            a.click();
            URL.revokeObjectURL(url);
        });
    };

    return React.createElement('div', { style: { maxWidth: '1000px', margin: '0 auto' } },
        React.createElement('h2', null, '② ユーザー利用モード'),
        React.createElement('p', { style: { color: '#555' } }, 'Canvas全体をタッチパッドのようにスライドして自分の画像を動かせます'),

        React.createElement('div', { 
            style: { 
                display: 'flex', 
                gap: '30px', 
                marginTop: '25px',
                flexDirection: isMobile ? 'column' : 'row'
            } 
        },
            React.createElement('div', { style: { width: isMobile ? '100%' : '320px' } },
                React.createElement('h3', null, '自分の画像をアップロード'),
                React.createElement('input', { type: 'file', accept: 'image/*', onChange: e => setUserImageFile(e.target.files[0]) }),

                React.createElement('h3', { style: { marginTop: '25px' } }, 'テンプレートを選択'),
                React.createElement('div', { 
                    style: { 
                        maxHeight: '380px', 
                        overflowY: 'auto', 
                        border: '1px solid #ddd', 
                        borderRadius: '8px',
                        background: '#fafafa',
                        marginBottom: '12px'
                    } 
                },
                    templates.length === 0 
                        ? React.createElement('p', { style: { padding: '20px', textAlign: 'center', color: '#888' } }, 'テンプレートがありません')
                        : templates.map(t => React.createElement('div', {
                            key: t.id,
                            onClick: () => setSelectedTemplate(t),
                            style: { 
                                padding: '12px 14px', 
                                borderBottom: '1px solid #eee', 
                                background: selectedTemplate?.id === t.id ? '#e3f2fd' : 'white',
                                cursor: 'pointer'
                            }
                        }, 
                            React.createElement('strong', null, t.name),
                            React.createElement('div', { style: { fontSize: '11px', color: '#666', marginTop: '3px' } }, 
                                `作者: ${t.creator_name || '匿名'}`
                            )
                        ))
                ),

                selectedTemplate && userImg && React.createElement('div', { 
                    style: { marginTop: '20px', background: '#fff3e0', padding: '16px', borderRadius: '10px' } 
                },
                    React.createElement('h4', { style: { marginTop: 0 } }, '自分の画像調整'),
                    React.createElement('div', { style: { margin: '10px 0' } }, 
                        'スケール: ', React.createElement('input', { type: 'range', min: '0.3', max: '3', step: '0.1', value: userParams.scale, onChange: e => setUserParams(p => ({...p, scale: +e.target.value})) })
                    ),
                    React.createElement('div', { style: { margin: '10px 0' } }, 
                        '回転: ', React.createElement('input', { type: 'range', min: '-180', max: '180', step: '5', value: userParams.rotation, onChange: e => setUserParams(p => ({...p, rotation: +e.target.value})) })
                    ),
                    React.createElement('div', { style: { margin: '10px 0' } }, 
                        '不透明度: ', React.createElement('input', { type: 'range', min: '0', max: '1', step: '0.05', value: userParams.opacity, onChange: e => setUserParams(p => ({...p, opacity: +e.target.value})) })
                    )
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
                    isDragging ? '移動中...' : 'Canvas上で指をスライドして画像を動かす')
            )
        ),

        React.createElement('div', { style: { textAlign: 'center', marginTop: '30px' } },
            React.createElement('button', {
                onClick: downloadResult,
                disabled: !userImg || !selectedTemplate,
                style: { 
                    padding: '16px 60px', 
                    fontSize: '18px', 
                    background: '#ff5722', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '50px',
                    opacity: (!userImg || !selectedTemplate) ? 0.6 : 1
                }
            }, '完成画像をダウンロード')
        )
    );
};

window.TemplateUser = TemplateUser;