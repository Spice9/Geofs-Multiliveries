let debug = false;
let version = "Release 2.0c";

async function multiliveries() {
  console.log("loading...")
  let mlUI = {
    "window": undefined,
    "opened": false
  };
  let externalAircraft = false;
  let watermarkOffset = 0;
  let livObj;
  let contributors;
  let overlayEnabled = false;
  await fetch("https://raw.githubusercontent.com/Spice9/Geofs-Multiliveries/main/dependencies/liveries.json")
    .then(res => res.json())
    .then(data => livObj = data);

  let updateMultiplayer = function() {
    Object.values(multiplayer.visibleUsers).forEach(function(e) {
        if (e.lastUpdate.st.lv > 1000) {
          var liv = livObj.aircraft[e.lastUpdate.st.lv - 1000].mptx;
          if (e.aircraft == 4140) {
            geofs.api.changeModelTexture(e.model._model, liv, 1);
          } else {
            geofs.api.changeModelTexture(e.model._model, liv, 0);
          }
        }
    })
  };
  if (typeof window.localStorage.mlFavorites === "undefined") {
    window.localStorage.mlFavorites = [];
  }
  let favorites = window.localStorage.mlFavorites.split(",");
  let currentPanelOrigin = "https://ariakim-taiyo.github.io/MLUI/";
  let mlButton = document.createElement("div");
  let mlIcon = document.createElement("i");
  mlButton.id = "mlButton";
  mlButton.className = "mdl-button mdl-js-button";
  mlButton.innerText = "Multiliveries ";
  mlIcon.className = "material-icons geofs-ui-bottom-icon";
  mlIcon.innerText = "flight_land";
  mlButton.appendChild(mlIcon);
  mlButton.addEventListener("click", function() {
    if (typeof mlUI.window === "object") { if (mlUI.window.closed) { mlUI.opened = false; } }
    if (mlUI.opened) {
      ui.notification.show("Panel is open in another window");
      if (debug) console.log("Duplicate open attempt");
      return;
    }
    mlUI.window = window.open(currentPanelOrigin, "_blank", "height=1000,width=1500");
    setTimeout(function(){
      mlUI.window.postMessage(
        {
          "type": "favorites",
          "favorites": favorites
        },
        "*"
      )
    }, 2000)
    mlUI.opened = true;
    if (!mlUI.window || mlUI.window.closed || typeof mlUI.window.closed == 'undefined') {
      ui.notification.show("Please allow popups on GeoFS");
      if (debug) console.log("No Popup Permission");
      mlUI.opened = false;
    }
  });
  if (document.getElementsByClassName("fmc-btn").length == 0) {
    document.getElementsByClassName("geofs-ui-bottom")[0].appendChild(mlButton);
  } else {
    document.getElementsByClassName("fmc-prog-info")[0].appendChild(mlButton);
  }

  document.querySelectorAll('[data-aircraft]').forEach(function(aircraft) {
    livObj.ids.forEach(function(id) {
      if (aircraft.dataset.aircraft.includes(id)) {
        aircraft.style.background = "linear-gradient(90deg, rgba(0,212,255,1) 0%, rgba(255,255,255,1) 15%, rgba(255,255,255,1) 100%)"
        if (!aircraft.innerHTML.includes("Multiliveries")) aircraft.innerHTML = aircraft.innerHTML + " [Multiliveries Frame]";
      }
    })
  })

  window.addEventListener('message', (e) => {
    e = e.data;
    if (debug) console.log(e);
    if (e.type === "livery") {
      if (e.custom) {
        changeLivery(e.livery, true);
      } else {
        changeLivery(e.livery, false);
      }
    }
    if (e.type === "vehicle") {
      geofs.aircraft.instance.change(e.definition, null);
    }
    if (e.type === "invalid") {
      console.log("Invalid client, please use the original code.");
      ui.notification.show("Invalid client, please use the original code.");
      return;
    }
    if (e.type === "test") {
      mlUI.window.postMessage(
        {
          "type": "answer",
          "payload": (multiliveries.toString())
        },
        "*"
      )
    }
    if (e.type === "offset") {
      watermarkOffset = e.offset;
      if (overlayEnabled) {
        changeLivery(e.livery, true);
      }
    }
    if (e.type === "favorites") {
      favorites = e.favorites;
      window.localStorage.mlFavorites = favorites.join();
    }
  });


  geofs.aircraft.Aircraft.prototype.change = function(a, b, c, d) {
    var e = this;
    a = a || this.aircraftRecord.id;
    c = this.load(a, this.getCurrentCoordinates(), c, d);
    if (isNaN(parseInt(a))) {
      e.loadLivery(b)
    } else {
      c.then(function() {
        e.loadLivery(b)
      });
    }
    if (typeof mlUI === "undefined") return;
    if (isNaN(parseInt(a))) {
      geofs.api.analytics.event("aircraft", "EXTERNAL AIRCRAFT");
      return c
    } else {
      geofs.api.analytics.event("aircraft", geofs.aircraftList[a].name);
      return c
    }
  };

  geofs.aircraft.Aircraft.prototype.load = function(a, b, c, d) {
    if (isNaN(parseInt(a)) && typeof livObj !== "undefined") {
      externalAircraft = true;
      var e = this;
      e.unloadAircraft();
      var x = e.parseRecord(JSON.stringify({
        id: 42069,
        name: "EXTERNAL AIRCRAFT",
        fullPath: "EXTERNAL AIRCRAFT",
        isPremium: 1,
        isCommunity: !1,
        definition: a
      }));
      setTimeout(function() { e.init(x, b, c, d); }, 1000)
    } else {
      externalAircraft = false;
      var e = this
        , f = geofs.aircraftList[a] && geofs.aircraftList[a].local ? geofs.aircraftList[a].path + "aircraft.json" : "/models/aircraft/load.php";
      if (typeof externalAircraft === "undefined") return;
      return new Promise(function(g, k) {
        e.id != a || c ? (geofs.doPause(1),
          e.unloadAircraft(),
          $.ajax(f, {
            data: {
              id: a,
              kc: geofs.killCache
            },
            dataType: "text",
            success: function(m, p, n) {
              if ("error" != p) {
                geofs.aircraftList[a] && geofs.aircraftList[a].local && (m = JSON.stringify({
                  id: a,
                  name: geofs.aircraftList[a].name,
                  fullPath: geofs.aircraftList[a].path,
                  isPremium: !1,
                  isCommunity: !1,
                  definition: btoa(m)
                }));
                var x = e.parseRecord(m)
              }
              //geofs.aircraft.instance.llaLocation = lastLla;
              x ? (geofs.aircraftList[a] && !geofs.aircraftList[a].local && (e.fullPath = e.aircraftRecord.fullPath),
                e.id = a,
                e.init(x, b, c, d)) : e.loadDefault("Could not load aircraft file");
              g()
            },
            error: function(m, p, n) {
              a != geofs.aircraft.default && e.loadDefault("Could not load aircraft file" + n);
              k()
            }
          })) : g()
      }
      )
    }
  };

  geofs.aircraft.Aircraft.prototype.addParts = function(a, b, c, d) {
    geofs.aircraft.instance.parts = {};
    c = c || 1;
    for (d = 0; d < a.length; d++) {
      var e = a[d];
      if (e.include) {
        var f = geofs.includes[e.include];
        $.extend(!0, e, f[0]);
        for (var g = 1; g < f.length; g++) {
          var k = Object.assign({}, f[g], {
            parent: e.name
          });
          k.name = e.name + k.name;
          a.push(k)
        }
      }
      if (e.indices && 0 < e.indices) {
        for (g = 2; g <= e.indices; g++)
          k = Object.assign({}, e, {
            indices: null
          }),
            k.name = e.name + g,
            k.node += g,
            a.push(k);
        e.name += "1";
        e.node += "1"
      }
    }
    if (typeof watermarkOffset === "undefined") return;
    for (d = 0; d < a.length; d++) {
      e = a[d];
      e.points = e.points || {};
      e.type = e.type || !1;
      e.brakesController = e.brakesController || !1;
      e.animations = e.animations || [];
      geofs.aircraft.instance.parts[e.name] = e;
      geofs.aircraft.instance.addOffsets(e, c);
      e.forceDirection && (e.forceDirection = AXIS_TO_INDEX[e.forceDirection]);
      e.rotation && (e.rotation = V3.toRadians(e.rotation));
      e.modelOnlyRotation && (e.modelOnlyRotation = V3.toRadians(e.modelOnlyRotation));
      e.scale = e.scale || [1, 1, 1];
      e.scale = V3.scale(e.scale, c);
      e.originalScale = e.scale;
      4 > geofs.version && (e.gltf2model = null);
      if (e.model || e.gltf2model)
        f = e.gltf2model ? e.gltf2model.url : e.model.url || e.model,
          b && "/" != f[0] && !e.include && (f = b + f),
          externalAircraft ? f = e.model : f = f,
          g = {
            shadows: e.shadows ? window[e.shadows] : SHADOWS_ALL,
            incrementallyLoadTextures: !1
          },
          e.gltf2model && e.gltf2model.shader && (g.customShader = geofs.api.generateShader(e.model.shader, b)),
          e["3dmodel"] = new geofs.api.Model(f, g),
          this.models.push(e["3dmodel"]._model),
          e.renderer && (e.rendererInstance = new instruments.Renderer(e.renderer));
      e.light && (e.lightBillboard = new geofs.fx.light(null, e.light, {
        scale: .2
      }),
        geofs.aircraft.instance.lights.push(e));
      e.object3d = new Object3D(e);
      e.suspension && (e.suspension.length ? (e.suspension.origin = [e.collisionPoints[0][0], e.collisionPoints[0][1], e.collisionPoints[0][2] + e.suspension.length],
        f = e.suspension.length) : (e.suspension.origin = [e.collisionPoints[0][0], e.collisionPoints[0][1], 0],
          f = -e.collisionPoints[0][2]),
        e.suspension.restLength = f,
        "rotation" == e.suspension.motion ? (f = V3.length(e.collisionPoints[0]),
          f = Math.atan2(e.collisionPoints[0][0] / f, e.collisionPoints[0][2] / f),
          f = {
            type: "rotate",
            axis: e.suspension.axis || "Y",
            value: e.name + "Suspension",
            ratio: (0 > f ? f + HALF_PI : f - HALF_PI) * RAD_TO_DEGREES * (e.suspension.ratio || 1)
          }) : f = {
            type: "translate",
            axis: e.suspension.axis || "Z",
            value: e.name + "Suspension",
            ratio: e.suspension.ratio || 1
          },
        e.animations.push(f),
        e.suspension.hardPoint = e.suspension.hardPoint || .5,
        e.points.suspensionOrigin = V3.dup(e.suspension.origin),
        geofs.aircraft.instance.suspensions.push(e));
      for (g = 0; g < e.animations.length; g++)
        f = e.animations[g],
          f.ratio = f.ratio || 1,
          f.offset = f.offset || 0,
          f.currentValue = null,
          f.delay && (f.ratio /= 1 - Math.abs(f.delay)),
          "rotate" == f.type && (k = f.method || "rotate",
            "parent" == f.frame && (k = "rotateParentFrame"),
            f.rotationMethod = e.object3d[k + f.axis]),
          "translate" == f.type && (geofs.isArray(f.axis) || (f.axis = AXIS_TO_VECTOR[f.axis]));
      "wheel" == e.type && (e.radius = e.radius || 1,
        e.arcDegree = e.radius * TWO_PI / 360,
        e.angularVelocity = 0,
        geofs.aircraft.instance.wheels.push(e));
      "airfoil" == e.type && (e.lift = 0,
        geofs.aircraft.instance.airfoils.push(e),
        e.stalls = e.stalls || !1,
        e.stallIncidence = e.stallIncidence || 12,
        e.zeroLiftIncidence = e.zeroLiftIncidence || 16,
        e.aspectRatio = e.aspectRatio || DEFAULT_AIRFOIL_ASPECT_RATIO,
        e.aspectRatioCoefficient = e.aspectRatio / e.aspectRatio + 2);
      "engine" == e.type && (e.rpm = 0,
        geofs.aircraft.instance.definition.originalInertia = geofs.aircraft.instance.definition.engineInertia,
        geofs.aircraft.instance.engines.push(e),
        e.contrail && (e.contrailEmitter = new geofs.fx.ParticleEmitter({
          off: !0,
          anchor: e.points.contrailAnchor,
          duration: 1E10,
          rate: .05,
          life: 4E4,
          easing: "easeOutQuart",
          startScale: .01,
          endScale: .01,
          randomizeStartScale: .02,
          randomizeEndScale: .15,
          startOpacity: .1,
          endOpacity: 1E-5,
          startRotation: "random",
          texture: "whitesmoke"
        })));
      "balloon" == e.type && (e.temperature = e.initialTemperature || 0,
        e.coolingSpeed = e.coolingSpeed || 0,
        geofs.aircraft.instance.balloons.push(e));
      if (e.collisionPoints) {
        f = e.collisionPoints;
        g = geofs.aircraft.instance.definition.contactProperties[e.contactType || e.type];
        for (k = 0; k < f.length; k++)
          f[k].part = e,
            f[k].contactProperties = g,
            geofs.aircraft.instance.collisionPoints.push(f[k]);
        e.volume || e.buoyancy || (e.volume = "airfoil" == e.type ? this.definition.mass / (400 * f.length) : .1,
          e.area = e.area || 0);
        e.dragVector = e.dragVector || [1, 1, 1];
        e.dragVector = V3.scale(e.dragVector, 1 / f.length)
      }
      e.volume && (e.buoyancy = WATER_DENSITY * GRAVITY * e.volume);
      e.controller && (geofs.aircraft.instance.controllers[e.controller.name] = e.controller)
    }
    for (d = 0; d < a.length; d++)
      e = a[d],
        "root" != e.name && (e.parent || (e.parent = "root"),
          geofs.aircraft.instance.parts[e.parent].object3d.addChild(e.object3d)),
        e.node && (e.object3d.setModel(e.object3d.findModelInAncestry()),
          e.manipulator && (b = e.manipulator,
            "string" === typeof b && (b = geofs.aircraft.instance.aircraftRecord.isCommunity ? null : geofs.utils.getFunctionFromString(b)),
            b && (geofs.aircraft.instance.manipulators[e.node] = b,
              controls.addNodeClickHandler(e.node, function(m) {
                controls.manipulator = geofs.aircraft.instance.manipulators[m];
                controls.mouse.down = 4
              }))))
  };


  function texWatermark(offset, texture) {
    var watermarkURL = "https://138772948-227015667470610340.preview.editmysite.com/uploads/1/3/8/7/138772948/overlay__1_.png";

    // Create a canvas element
    let canvas = new geofs.api.Canvas({
      width: 500
    });
    let ctx = canvas.context;

    // Apply the image data from `texture` to the canvas
    let img = new Image();
    img.src = texture;
    img.crossOrigin = 'anonymous'; // Ensure cross-origin compatibility
    img.onload = function() {
      canvas.canvas.width = img.width;
      canvas.canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      // Apply the image data from the watermarkURL on top of the existing image
      /*let watermarkImg = new Image();
      watermarkImg.src = watermarkURL;
      watermarkImg.crossOrigin = 'anonymous'; // Ensure cross-origin compatibility
      watermarkImg.onload = function() {
        ctx.globalAlpha = 0.25; // Set opacity
        let watermarkWidth = watermarkImg.width * 0.25; // Make watermark 75% smaller
        let watermarkHeight = watermarkImg.height * 0.25;
        for (let y = -Math.abs(offset); y < canvas.canvas.height; y += watermarkHeight) {
          for (let x = -Math.abs(offset); x < canvas.canvas.width; x += watermarkWidth) {
            ctx.drawImage(watermarkImg, x, y, watermarkWidth, watermarkHeight); // Apply offset
          }
        }*/
        let dataURI = canvas.canvas.toDataURL('image/png');
        if (debug) console.log(dataURI);
        if (geofs.aircraft.instance.id == 4140) {
          if (texture.toString().includes("|")) {
            var sL = texture.split("|");
            var composite = sL[1];
            var normal = sL[2];
            geofs.api.changeModelTexture(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, composite, 2);
            geofs.api.changeModelTexture(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, normal, 0);
            texture = sL[0];
          }
          geofs.api.setModelTextureFromCanvas(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, canvas, 1);
          return;
        }
        geofs.api.setModelTextureFromCanvas(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, canvas, 0);
      };
    };
  }

  function changeLivery(livery, custom) {
    var livId = livery + 1000;
    if (debug) console.log("Livery Change Request as " + "'" + livery + "'");
    if (custom) {
      overlayEnabled = true;
      //geofs.fx.expOverlay.update();
      texWatermark(watermarkOffset, livery);
      if (debug) console.log("livery changed to " + livery);
    } else {
      var la = livObj.aircraft;
      livery = la[livery].livery;
      overlayEnabled = false;
      //geofs.fx.expOverlay.update();
      if (livery.toString().includes("https://")) {
        if (geofs.aircraft.instance.id == 4140) {
          if (livery.toString().includes("|")) {
            var sL = livery.split("|");
            var composite = sL[1];
            var normal = sL[2];
            geofs.api.changeModelTexture(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, composite, 2);
            geofs.api.changeModelTexture(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, normal, 0);
            livery = sL[0];
          }
          geofs.api.changeModelTexture(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, livery, 1);
          return;
        }
        geofs.api.changeModelTexture(geofs.aircraft.instance.definition.parts[0]["3dmodel"]._model, livery, 0);
        if (debug) console.log("livery changed to " + livery);
      } else {
        geofs.aircraft.instance.loadLivery(livery);
        if (debug) console.log("livery changed to " + livery);
      }
    }
    geofs.aircraft.instance.liveryId = livId;
  }

  let mpRefresh = setInterval(function() {
    updateMultiplayer();
  }, 1000)
  console.log("Loaded!");
  console.log("Version: " + version);
  await fetch("https://raw.githubusercontent.com/Spice9/Geofs-Multiliveries/main/dependencies/contributors.txt")
  .then(res => res.json())
   .then(data => contributors = data)
  var message = '';
  setTimeout(function(){
    console.log("Code by Spice9 and AriakimTaiyo, livery contributions by:");
  contributors.forEach(function(e){
    if (message === "") {
      message = message + e
    } else {
      if (contributors[contributors.length - 1] === e) {
        message = message + ", and " + e;
      } else {
        message = message + ", " + e
      }
    }
  })
  console.log(message)
  }, 1000)
  //end of ml function-
}

multiliveries();
