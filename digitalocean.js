$(document).ready(async function () {
    let do_api_keys = $('#digitalocean-data').html().trim().split("\n");
    const ips = Object.fromEntries(((getcache_localstorage('cookie_localdata_data') || '').trim().split('\n').filter(Boolean).map(e => {try {const j = JSON.parse(e); return j?.ip && j?.domain ? [j.ip, j.domain] : null; } catch {return null; } }).filter(Boolean)) );
	window.localdata_ips = ips;

    await Promise.all(do_api_keys.map(async (jss, i) => {
        let parsed = JSON.parse(jss);
        let keys = parsed.api;

        let dts = await digitalocean_account(keys);

        let data = dts.account;

        let badge = {
            active: 'success',
            warning: 'warning',
            locked: 'danger'
        }[data.status] || 'secondary';

        if( data.status == 'locked' ){
	        let htm = `
	        <div class="col-md-6 mb-3">
	            <div class="card h-100">
	                <div class="card-header d-flex justify-content-between align-items-center">
	                    <h5>Accounts #${i}</h5>
                        <div class="alert alert-${badge}" role="alert">Locked</div>
	                </div>
	                <div class="card-body">
	                    <p>Email: ${parsed.email}</p>
	                    <p>Account Locked</p>
	                </div>
	                <div class="card-footer d-flex justify-content-between">
	                    <span>Balance: -</span>
	                    <span>Limit: -</span>
	                </div>
	            </div>
	        </div>`;
	        $('#digitalocean-accounts').append(htm);
        }else{
            let [billing, droplets] = await Promise.all([
                digitalocean_balance(keys),
                digitalocean_droplets(keys)
            ]);

            // let dropletList = '';
            // if (droplets.droplets?.length) {
            //     droplets.droplets.forEach(d => {
            //     	if( d.networks.v4[0].ip_address === false || d.networks.v4[0].ip_address === null || d.networks.v4[0].ip_address === '' || d.networks.v4[0].ip_address.length == 0 ){ return; }
            //     	let linkednot = window.localdata_ips[d.networks.v4[0].ip_address] ? `<span class="text-success" data-bs-toggle="tooltip" data-bs-placement="top" data-bs-title="${window.localdata_ips[d.networks.v4[0].ip_address]}">Linked</span>` : '<span class="text-danger">Not Linked</span>';
            //     	let ipv = `<a class="link-body-emphasis" href="https://${d.networks.v4[0].ip_address}:8443/" target="_blank">${d.networks.v4[0].ip_address}</a>`;

            //     	let statusd = '';
			// 		if( d.status == 'active' ){
			// 			statusd = '<span class="text-success">Active</span>';
			// 		} else if( d.status == 'off' ){
			// 			statusd = `<a class="text-warning" href="#" onClick="turnOn(this, '${d.id}', '${keys}')">${d.status}</a>`;
			// 		}else{
			// 			statusd = `<span class="text-warning">${d.status}</a>`;
			// 		}

            //         let metrics = await droplet_metrics(d, keys);

            //         let lastCpu = metrics?.cpu?.slice(-1)[0];
            //         let lastMem = metrics?.memory?.slice(-1)[0];

            //         let metrics_cpu = lastCpu?.value ?? 'N/A';
            //         let metrics_memory = lastMem?.percent ?? 'N/A';
            //         let metrics_bandwidth = metrics?.bandwidth ?? 'N/A';

            //         dropletList += `<li class="list-group-item list-group-item-action list-group-item-primary pt-1 pb-1 d-flex align-items-center">
            //             <div class="flex-grow-1">
            //                 <div>[<span class="sizeslug">${d.size_slug}</span>] ${ipv}</div>
            //                 <div class="text-muted" data-metrics="${d.id}">cpu: ${metrics_cpu} | memory : ${metrics_memory} | bandwith : ${metrics_bandwidth}</div>
            //             </div>
            //             <div class="me-3 text-nowrap">[${linkednot}] [<span class="text-success">${statusd}</span>]</div>
            //         	<div class="ms-auto text-end"><a href="#" class="text-warning" onClick="resizeDropletFlow(this, '${keys}', '${d.id}')">Upgrade</a></div>
            //         	<div class="ms-3 text-end"><a href="#" class="text-danger" onClick="digitalocean_delete_droplets(this, '${keys}', '${d.id}', '${d.networks.v4[0].ip_address}')">delete</a></div>
            //         </li>`;
            //     });
            // }
            let dropletListArr = await Promise.all(
                droplets.droplets.map(async d => {

                    if (!d.networks.v4[0]?.ip_address) return '';

                    let linkednot = window.localdata_ips[d.networks.v4[0].ip_address] ? `<span class="text-success" data-bs-toggle="tooltip" data-bs-placement="top" data-bs-title="${window.localdata_ips[d.networks.v4[0].ip_address]}">Linked</span>` : '<span class="text-danger">Not Linked</span>';
                    let ipv = `<a class="link-body-emphasis" href="https://${d.networks.v4[0].ip_address}:8443/" target="_blank">${d.networks.v4[0].ip_address}</a>`;

                    let statusd = '';
                    if( d.status == 'active' ){
                        statusd = `<a class="text-success" href="#" onClick="turnOff(this, '${d.id}', '${keys}')">Active</a>`;
                    } else if( d.status == 'off' ){
                        statusd = `<a class="text-warning" href="#" onClick="turnOn(this, '${d.id}', '${keys}')">${d.status}</a>`;
                    } else {
                        statusd = `<span class="text-danger">${d.status}</a>`;
                    }

                    let metrics_cpu = '0';
                    let metrics_memory = '0';
                    let metrics_bandwidth = '0';

                    if (d.status === 'active') {
                        try {
                            let metrics = await droplet_metrics(d, keys);

                            let lastCpu = metrics?.cpu?.slice(-1)[0];
                            let lastMem = metrics?.memory?.slice(-1)[0];

                            metrics_cpu = lastCpu?.value ?? 'N/A';
                            metrics_memory = lastMem?.percent ?? 'N/A';
                            metrics_bandwidth = metrics?.bandwidth ?? 'N/A';

                        } catch (e) {
                            console.warn('metrics error droplet:', d.id, e);
                        }
                    }

                    return `<li class="list-group-item list-group-item-action list-group-item-primary pt-1 pb-1 d-flex align-items-center">
                        <div class="flex-grow-1">
                            <div>[<span class="sizeslug">${d.size_slug}</span>] ${ipv}</div>
                            <div class="text-muted" data-metrics="${d.id}">cpu: ${metrics_cpu} | memory : ${metrics_memory} | bandwidth : ${metrics_bandwidth}</div>
                            <div class="text-muted" data-metrics="${d.id}">vcpu: ${d.vcpus} | ram : ${d.memory} | disk : ${d.disk}GB</div>
                        </div>
                        <div class="me-3 text-nowrap">[${linkednot}] [${statusd}]</div>
                        <div class="ms-auto text-end"><a href="#" class="text-warning" onClick="resizeDropletFlow(this, '${keys}', '${d.id}')">Upgrade</a></div>
                        <div class="ms-3 text-end"><a href="#" class="text-danger" onClick="digitalocean_delete_droplets(this, '${keys}', '${d.id}', '${d.networks.v4[0].ip_address}')">delete</a></div>
                    </li>`;
                })
            );

            let dropletList = dropletListArr.join('');

            let htm = `
            <div class="col-md-6 mb-3">
                <div class="card h-100">
	                <div class="card-header d-flex justify-content-between align-items-center">
                        <h5>Accounts #${i}</h5>
                        <div class="alert alert-${badge}" role="alert">${data.status}</div>
                    </div>
                    <div class="card-body">
                        <p>Email: ${data.email}</p>
                        <p>${data.status_message}</p>
                        <ul class="list-group list-group-flush" style="font-size:0.9rem">
                            ${dropletList}
                        </ul>
                    </div>
                    <div class="card-footer d-flex justify-content-between">
                        <span>Balance: `+formatDollar(0-parseFloat(billing.month_to_date_balance || 0).toFixed(2))+`</span>
                        <span>Droplets: `+droplets.meta.total+`/${data.droplet_limit}</span>
                    </div>
                </div>
            </div>`;
	        $('#digitalocean-accounts').append(htm);
        }
    })
    );
});
function digitalocean_account(keys){
	return $.ajax({
		url: 'https://api.digitalocean.com/v2/account',
		headers: {'Authorization': 'Bearer '+keys},
		dataType: 'json',
		success: function(response){
			return response;
		}
	});
}
function digitalocean_balance(keys){
	return $.ajax({
		url: 'https://api.digitalocean.com/v2/customers/my/balance',
		headers: {'Authorization': 'Bearer '+keys},
		dataType: 'json',
		success: function(response){
			return response;
		}
	});
}
function digitalocean_droplets(keys){
	return $.ajax({
		url: 'https://api.digitalocean.com/v2/droplets?page=1&per_page=200',
		headers: {'Authorization': 'Bearer '+keys},
		dataType: 'json',
		success: function(response){
			return response;
		}
	});
}
function turnOff(el, droplet_id, token) {
    const $el = $(el);
    $el.removeClass().addClass('text-info-emphasis').text('shuttingdown').off('click');

    return doDigitalOceanAction(droplet_id, token, {
        type: "power_off"
    })
    .then(() => new Promise(r => setTimeout(r, 5000)))
    .then(() => {
        $el.removeClass().addClass('text-warning').text('off').attr('onclick', `turnOn(this, '${droplet_id}', '${token}')`);
    });
}
function turnOn(el, droplet_id, token) {
    const $el = $(el);

    $el.removeClass().addClass('text-info-emphasis').text('activating').off('click');

    return doDigitalOceanAction(droplet_id, token, {
        type: "power_on"
    })
    .then(() => new Promise(r => setTimeout(r, 5000)))
    .then(() => {
        $el.removeClass().addClass('text-success').text('Active').attr('onclick', `turnOff(this, '${droplet_id}', '${token}')`);
    });
}
function doDigitalOceanAction(droplet_id, token, data) {
    return $.ajax({
        url: 'https://api.digitalocean.com/v2/droplets/' + droplet_id + '/actions',
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
        },
        data: JSON.stringify(data)
    });
}
function resizeDropletFlow(el, token, droplet_id) {
    let $li = $(el).closest('li');

    // ✔ urutan prioritas (tinggal tambah saja)
    let sizes = [
        's-1vcpu-1gb-35gb-intel',
        's-1vcpu-2gb',
        's-1vcpu-2gb-intel',
        's-1vcpu-2gb-amd'
    ];

    let final_size = null;

    $li.find('.sizeslug').text('Upgrading...');

    return doDigitalOceanAction(droplet_id, token, {
        type: "shutdown"
    })

    .then(() => new Promise(r => setTimeout(r, 10000)))

    // ✔ fungsi recursive untuk coba size satu per satu
    .then(() => tryResizeSequentially(droplet_id, token, sizes, 0))

    .then((used_size) => {
        final_size = used_size;

        return new Promise(r => setTimeout(r, 5000));
    })

    // power on
    .then(() => {
        return doDigitalOceanAction(droplet_id, token, {
            type: "power_on"
        });
    })

    .then(() => {
        $li.find('.sizeslug').text(final_size);
        console.log("Selesai:", final_size);
    })

    .catch(err => {
        console.error("Semua size gagal:", err.responseText || err);
        $li.find('.sizeslug').text('Failed');
    });
}

function tryResizeSequentially(droplet_id, token, sizes, index) {

    if (index >= sizes.length) {
        return Promise.reject("Tidak ada size yang berhasil");
    }

    let size = sizes[index];
    console.log("Coba resize:", size);

    return doDigitalOceanAction(droplet_id, token, {
        type: "resize",
        resize_disk: true,
        size: size
    })

    .then(() => {
        // ✔ sukses → return size yang dipakai
        return size;
    })

    .catch(err => {
        console.warn("Gagal:", size);

        // lanjut ke size berikutnya
        return tryResizeSequentially(droplet_id, token, sizes, index + 1);
    });
}
function digitalocean_delete_droplets(el, keys, droplet_id, droplet_ip){
	let konfirmasi = confirm("Apakah Anda yakin menghapus "+droplet_ip+" droplets_id : "+droplet_id);
	if(!konfirmasi) return;

	let $li = $(el).closest('li');

	$.ajax({
		url: 'https://api.digitalocean.com/v2/droplets/' + droplet_id,
		method: 'DELETE',
		headers: {
			'Authorization': 'Bearer ' + keys
		},
		complete: function(xhr){
			// DigitalOcean DELETE biasanya return 204
			if(xhr.status === 204 || xhr.status === 200){
				$li.remove();
			}else{
				console.error('Gagal hapus:', xhr.status, xhr.responseText);
				alert('Gagal menghapus droplet');
			}
		},
		error: function(xhr){
			console.error('Error:', xhr.status, xhr.responseText);
			alert('Request error');
		}
	});
}

const CACHE_TTL = 300 * 1000; // 5 menit

async function droplet_metrics(droplet, token) {

    const cacheKey = droplet.id;
    const nowTime = Date.now();

    if( getcache_localstorage(`metrics_${cacheKey}`) !== null ){
        return getcache_localstorage(`metrics_${cacheKey}`);
    }

    const now = Math.floor(Date.now() / 1000);
    const from = now - 3600;

    function formatBytes(bytes) {

        if (typeof bytes !== 'number' || isNaN(bytes) || bytes <= 0) {
            return '0 B';
        }

        const sizes = ['B','KB','MB','GB','TB','PB'];

        let i = Math.floor(Math.log(bytes) / Math.log(1024));

        // 🔥 clamp biar tidak out of range
        if (i >= sizes.length) i = sizes.length - 1;

        return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + sizes[i];
    }

    async function fetch(type, extra = '') {
        let url = `https://api.digitalocean.com/v2/monitoring/metrics/droplet/${type}?host_id=${droplet.id}&start=${from}&end=${now}${extra}`;

        return $.ajax({
            url,
            method: 'GET',
            headers: { Authorization: 'Bearer ' + token }
        });
    }

    // ===== CPU =====
    let cpuRes = await fetch('cpu');

    let cpuUsage = [];

    let idleSeries = cpuRes.data.result.find(r => r.metric.mode === 'idle');

    if (idleSeries) {
        let prevVal = null;
        let prevTime = null;

        idleSeries.values.forEach(v => {
            let ts = v[0];
            let val = parseFloat(v[1]);

            if (prevVal !== null) {
                let deltaVal = val - prevVal;
                let deltaTime = ts - prevTime;

                let idleRate = deltaVal / deltaTime;
                let usage = (1 - idleRate) * 100;

                cpuUsage.push({
                    time: new Date(ts * 1000).toLocaleTimeString(),
                    value: usage.toFixed(2) + ' %'
                });
            }

            prevVal = val;
            prevTime = ts;
        });
    }

    // ===== MEMORY (AVAILABLE → USED) =====
    let memRes = await fetch('memory_available');

    let totalRAM = droplet.memory * 1024 * 1024; // MB → bytes

    let memory = memRes.data.result[0].values.map(v => {
        let available = parseFloat(v[1]);
        let used = totalRAM - available;

        return {
            time: new Date(v[0] * 1000).toLocaleTimeString(),
            used: formatBytes(used),
            available: formatBytes(available),
            percent: ((used / totalRAM) * 100).toFixed(2) + ' %'
        };
    });

    // ===== BANDWIDTH =====
    let bwRes = await fetch('bandwidth', '&interface=public&direction=outbound');

    let totalBW = 0;

    let values = bwRes.data.result[0]?.values || [];

    for (let i = 1; i < values.length; i++) {

        let t1 = values[i - 1][0];
        let v1 = parseFloat(values[i - 1][1]);

        let t2 = values[i][0];
        let v2 = parseFloat(values[i][1]);

        let dt = t2 - t1;

        // trapezoidal integration
        totalBW += ((v1 + v2) / 2) * dt;
    }

    let bandwidth = formatBytes(totalBW);

    let result = {
        cpu: cpuUsage,
        memory: memory,
        bandwidth: bandwidth
    };

    setcache_localstorage(`metrics_${cacheKey}`, result, CACHE_TTL);
    return result;
}
function formatDollar(val) {
    val = parseFloat(val || 0);

    return (val < 0) ? '<span class="text-danger">-$' + Math.abs(val).toFixed(2) + "</span>" : '<span class="text-success">$' + val.toFixed(2) + '</span>';
}
